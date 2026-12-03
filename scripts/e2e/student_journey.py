"""End-to-end student journey in a real browser (username accounts).

usage: python3 scripts/e2e/student_journey.py BASE_URL [--width 375] [--shots DIR]

Needs a site in username mode (no email configured) and creates a throwaway
account. Never run it against production; it is for local or staging-like
servers. Prints one line per check and exits non-zero on the first failure.
"""
import asyncio, os, re, secrets, sys
from playwright.async_api import async_playwright, expect

BASE = sys.argv[1].rstrip("/")
WIDTH = int(sys.argv[sys.argv.index("--width") + 1]) if "--width" in sys.argv else 375
SHOTS = sys.argv[sys.argv.index("--shots") + 1] if "--shots" in sys.argv else None
LESSON = "/courses/geometry/units/transformations/lessons/translations"
if any(h in BASE for h in ("eurekastem.pages.dev", "eureka-and-beyond.pages.dev")) and "staging" not in BASE:
    sys.exit("Refusing to create test accounts on production.")

USER = "e2e_" + secrets.token_hex(4)
PW1, PW2 = "first long password", "second long password"


def ok(msg): print(f"  ✓ {msg}")


async def shot(pg, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        await pg.screenshot(path=f"{SHOTS}/{name}-{WIDTH}.png", full_page=True)


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await browser.new_context(viewport={"width": WIDTH, "height": 900}, accept_downloads=True)
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:160]))
        pg.on("console", lambda m: errors.append(m.text[:160]) if m.type == "error" and "429" not in m.text and "status of 401" not in m.text else None)  # 401: the deliberate failed sign-in

        # 1. Sign up; the recovery code must be saved before continuing.
        await pg.goto(BASE + "/register")
        await pg.get_by_label("Display name").fill("E2E Student")
        await pg.get_by_label("Username").fill(USER)
        await pg.get_by_label("Password").fill(PW1)
        await pg.get_by_role("checkbox").first.check()
        await pg.get_by_role("button", name="Create account").click()
        code_el = pg.locator("p.font-mono")
        await expect(code_el).to_be_visible()
        code1 = (await code_el.inner_text()).strip()
        assert re.fullmatch(r"[A-Z2-9]{4}(-[A-Z2-9]{4}){3}", code1), code1
        go = pg.get_by_role("button", name="Go to your dashboard")
        assert await go.is_disabled()
        async with pg.expect_download() as dl:
            await pg.get_by_role("button", name="Download as a file").click()
        text = open(await (await dl.value).path()).read()
        assert code1 in text and USER in text
        await shot(pg, "1-recovery-code")
        await pg.get_by_label("I've saved my recovery code somewhere safe.").check()
        await go.click()
        await expect(pg).to_have_url(re.compile(r"/dashboard"))
        await expect(pg.locator("main")).to_contain_text("Pick a course to start")
        assert "Confirm your email" not in await pg.locator("main").inner_text()
        ok(f"signed up as {USER}; recovery code shown, downloadable, required before continuing; no email prompt")

        # 2. No enrol step: opening a lesson adds its course to "My courses".
        await pg.goto(BASE + "/courses/geometry")
        assert await pg.get_by_role("button", name=re.compile("^Enroll", re.I)).count() == 0
        ok("course page has no Enroll button")

        # 3. Practice: a wrong answer, then the right one.
        await pg.goto(BASE + LESSON)
        await pg.get_by_role("tab", name="Practice").click()
        first = pg.locator("article.card").first
        box = first.get_by_placeholder("Your answer")
        await box.fill("(2,2)")
        await first.get_by_role("button", name="Check answer").click()
        await expect(first).to_contain_text(re.compile("Not quite|Try again|incorrect", re.I))
        await box.fill("( 1 , 3 )")
        await first.get_by_role("button", name="Check answer").click()
        await expect(first).to_contain_text(re.compile("Correct", re.I))
        await shot(pg, "3-practice")
        ok("practice: wrong answer rejected, right answer (with spaces) accepted")

        # 4. Complete the lesson.
        await pg.get_by_role("button", name="Mark as complete").click()
        await expect(pg.get_by_role("button", name="Completed")).to_be_visible()
        ok("lesson marked complete")

        # 5. Dashboard numbers.
        await pg.goto(BASE + "/dashboard")
        await pg.wait_for_timeout(1500)
        body = await pg.locator("main").inner_text()
        await shot(pg, "5-dashboard")
        assert "Geometry" in body, body[:400]
        assert re.search(r"Up next · Geometry\s*\n\s*(?!Translations)\S", body), body[:300]
        assert re.search(r"Lessons completed\s*\n\s*1\b", body), body[:600]
        assert re.search(r"Questions solved\s*\n\s*1\b", body) and "0 right on the first try · 1 tried" in body, body[:800]
        ok("dashboard: 'Up next' points past the finished lesson; 1 completed; 1 solved, 0 on the first try")

        # 6. Sign out, sign back in: progress kept.
        await ctx.clear_cookies()
        await pg.goto(BASE + "/login")
        await pg.get_by_label("Username").fill(USER.upper())
        await pg.get_by_label("Password").fill(PW1)
        await pg.get_by_role("button", name="Sign in").click()
        await expect(pg).to_have_url(re.compile(r"/dashboard"))
        await pg.goto(BASE + LESSON)
        await expect(pg.get_by_role("button", name="Completed")).to_be_visible()
        ok("signed back in (username case-insensitive); lesson still completed")

        # 7. Forgot password with the recovery code.
        await ctx.clear_cookies()
        await pg.goto(BASE + "/forgot-password")
        await pg.get_by_label("Username").fill(USER)
        await pg.get_by_label("Recovery code").fill(code1.lower().replace("-", " "))
        await pg.get_by_label("New password").fill(PW2)
        await pg.get_by_role("button", name="Reset password").click()
        code2 = (await pg.locator("p.font-mono").inner_text()).strip()
        assert code2 != code1
        await pg.get_by_label("I've saved my recovery code somewhere safe.").check()
        await pg.get_by_role("button", name="Sign in").click()
        await pg.get_by_label("Username").fill(USER)
        await pg.get_by_label("Password").fill(PW2)
        await pg.get_by_role("button", name="Sign in").click()
        await expect(pg).to_have_url(re.compile(r"/dashboard"))
        ok("reset password with the recovery code; new code issued; signed in with the new password")

        # 8. Settings: new recovery code, export, delete.
        await pg.goto(BASE + "/settings")
        await pg.get_by_label("Enter your password to confirm").fill(PW2)
        await pg.get_by_role("button", name="Get a new recovery code").click()
        code3 = (await pg.locator("p.font-mono").inner_text()).strip()
        assert code3 not in (code1, code2)
        ok("settings: issued a new recovery code")
        await pg.get_by_label("I've saved my recovery code somewhere safe.").check()
        await pg.get_by_role("button", name="Done").click()

        async with pg.expect_download() as dl:
            await pg.get_by_role("button", name="Download my data").click()
        export = open(await (await dl.value).path()).read()
        assert "Translations" in export and "E2E Student" in export, export[:300]
        for secret in ("password_hash", "recovery_hash", "password_salt", "recovery_salt", "accounts.invalid"):
            assert secret not in export, f"export leaks {secret}"
        ok("export: includes progress, no password/recovery hashes or placeholder address")

        await pg.get_by_role("button", name="Delete account").click()
        dialog = pg.get_by_role("dialog")
        await dialog.get_by_label("Enter your password to confirm").fill(PW2)
        await dialog.get_by_role("button", name="Delete permanently").click()
        await pg.wait_for_timeout(1500)
        await ctx.clear_cookies()
        await pg.goto(BASE + "/login")
        await pg.get_by_label("Username").fill(USER)
        await pg.get_by_label("Password").fill(PW2)
        await pg.get_by_role("button", name="Sign in").click()
        await expect(pg.locator("main")).to_contain_text("don't match")
        ok("deleted the account; signing in no longer works")

        assert not errors, errors
        ok("no console or page errors")
        await browser.close()


asyncio.run(main())
