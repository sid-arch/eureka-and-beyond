// Creates the Owner account on a site without email (username accounts).
//
//   node scripts/create-owner.mjs --username Creator_Sid --env preview
//
// - Refuses if the username is already taken; changes nothing else.
// - The password comes from OWNER_PASSWORD, or a strong one is generated. The
//   password and a recovery code are printed once; only their hashes are stored.
// - You must name the target. Production needs the explicit flag --production.
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const username = arg("--username")?.trim();
const displayName = arg("--display-name")?.trim() || username;
const env = arg("--env");
const production = args.includes("--production");
const local = args.includes("--local");
if (!username || !/^[A-Za-z0-9_-]{3,30}$/.test(username)) { console.error("Usage: node scripts/create-owner.mjs --username Name_1 (--env preview | --local | --production)"); process.exit(1); }
if (!env && !production && !local) { console.error("Choose a target: --env preview (staging), --local, or --production."); process.exit(1); }
if (env && env !== "preview") { console.error(`Unknown --env "${env}".`); process.exit(1); }

const pick = (alphabet, n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => alphabet[b % alphabet.length]).join("");
let password = process.env.OWNER_PASSWORD;
const generated = !password;
if (!password) password = pick("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", 20).replace(/(.{5})(?=.)/g, "$1-");
if (password.length < 10) { console.error("Password must be at least 10 characters."); process.exit(1); }
const recovery = pick("ABCDEFGHJKMNPQRSTUVWXYZ23456789", 16).match(/.{4}/g).join("-");

const toHex = (b) => Buffer.from(b).toString("hex");
async function pbkdf2(secret) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
  return { hash: toHex(hash), salt: toHex(salt) };
}
const pw = await pbkdf2(password);
const rc = await pbkdf2(recovery.replace(/-/g, ""));
const id = `usr_${crypto.randomUUID().replace(/-/g, "")}`;
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const stamp = new Date().toISOString().replace(/\.\d+Z$/, "Z");

const sql = `
INSERT INTO users (id, email, username, email_verified_at, display_name, password_hash, password_salt, password_iterations,
                   recovery_hash, recovery_salt, recovery_iterations, role, age_attested_13)
VALUES (${q(id)}, ${q(`${id}@accounts.invalid`)}, ${q(username)}, ${q(stamp)}, ${q(displayName)}, ${q(pw.hash)}, ${q(pw.salt)}, 100000,
        ${q(rc.hash)}, ${q(rc.salt)}, 100000, 'owner', 1);
INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata)
VALUES (${q(`aud_${crypto.randomUUID().replace(/-/g, "")}`)}, NULL, 'owner.created', 'user', ${q(id)}, '{"via":"cli"}');
`;
const db = env === "preview" ? "eureka-db-staging" : local ? "DB" : "eureka-db";
const flags = local ? ["--local"] : ["--remote"];
if (env) flags.push("--env", env);
console.log(`Target: ${db} ${flags.join(" ")}  username: ${username}`);
const dir = mkdtempSync(join(tmpdir(), "eab-"));
const file = join(dir, "owner.sql");
writeFileSync(file, sql, { mode: 0o600 });
try {
  const check = execFileSync("npx", ["wrangler", "d1", "execute", db, ...flags, "--json", "--command", `SELECT COUNT(*) AS n FROM users WHERE username = ${q(username)} COLLATE NOCASE`], { encoding: "utf8" });
  if (JSON.parse(check.slice(check.indexOf("[")))[0]?.results?.[0]?.n) { console.error("That username is taken. Nothing changed."); process.exit(1); }
  execFileSync("npx", ["wrangler", "d1", "execute", db, ...flags, "--file", file], { stdio: ["ignore", "ignore", "inherit"] });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`Owner account created: ${username}`);
if (generated) console.log(`Temporary password (shown once; change it in Account → Settings): ${password}`);
console.log(`Recovery code (shown once; keep it safe): ${recovery}`);
