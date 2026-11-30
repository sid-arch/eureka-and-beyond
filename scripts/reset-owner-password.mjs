// Sets a new password for an existing Owner account, for when the Owner is locked out.
//
//   node scripts/reset-owner-password.mjs --email you@example.com --env preview
//
// - Only the account with that email AND role 'owner' is changed; no other data is touched.
// - The new password comes from OWNER_PASSWORD, or a strong one is generated and printed once.
// - All of that account's sessions and unused reset links are revoked; an audit entry is written.
// - You must name the target. Production needs the explicit flag
//   --production, so it can't happen by accident.
import { execFileSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const email = arg("--email")?.trim().toLowerCase();
const env = arg("--env");
const production = args.includes("--production");
const local = args.includes("--local");
if (!email) { console.error("Usage: node scripts/reset-owner-password.mjs --email you@example.com (--env preview | --local | --production)"); process.exit(1); }
if (!env && !production && !local) { console.error("Choose a target: --env preview (staging), --local, or --production."); process.exit(1); }
if (env && env !== "preview") { console.error(`Unknown --env "${env}".`); process.exit(1); }

let password = process.env.OWNER_PASSWORD;
let generated = false;
if (!password) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  password = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("").replace(/(.{5})(?=.)/g, "$1-");
  generated = true;
}
if (password.length < 10) { console.error("Password must be at least 10 characters."); process.exit(1); }

const toHex = (b) => Buffer.from(b).toString("hex");
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
const hash = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256);
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const owner = `(SELECT id FROM users WHERE email = ${q(email)} AND role = 'owner')`;

const sql = `
INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, metadata)
SELECT ${q(`aud_${crypto.randomUUID().replace(/-/g, "")}`)}, NULL, 'owner.password_reset', 'user', id, '{"via":"cli"}'
FROM users WHERE email = ${q(email)} AND role = 'owner';
DELETE FROM sessions WHERE user_id = ${owner};
DELETE FROM auth_tokens WHERE user_id = ${owner} AND used_at IS NULL;
UPDATE users SET password_hash = ${q(toHex(hash))}, password_salt = ${q(toHex(salt))}, password_iterations = 100000
WHERE email = ${q(email)} AND role = 'owner';
`;
const dir = mkdtempSync(join(tmpdir(), "eab-"));
const file = join(dir, "reset.sql");
writeFileSync(file, sql, { mode: 0o600 });
const db = env === "preview" ? "eureka-db-staging" : local ? "DB" : "eureka-db";
const flags = local ? ["--local"] : ["--remote"];
if (env) flags.push("--env", env);
console.log(`Target: ${db} ${flags.join(" ")}  account: ${email}`);
try {
  const check = execFileSync("npx", ["wrangler", "d1", "execute", db, ...flags, "--json", "--command", `SELECT COUNT(*) AS n FROM users WHERE email = ${q(email)} AND role = 'owner'`], { encoding: "utf8" });
  const parsed = JSON.parse(check.slice(check.indexOf("[")));
  if (!parsed[0]?.results?.[0]?.n) { console.error("No Owner account with that email. Nothing changed."); process.exit(1); }
  execFileSync("npx", ["wrangler", "d1", "execute", db, ...flags, "--file", file], { stdio: ["ignore", "ignore", "inherit"] });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log("Password reset. All existing sessions for this account were signed out.");
if (generated) console.log(`Temporary password (shown once; change it in Account → Settings): ${password}`);
