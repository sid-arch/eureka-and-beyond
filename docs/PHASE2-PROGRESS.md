# Phase II: production readiness progress

This is the persistent record of Phase II work, so any session can resume. Update it at the end of every phase or session.

**Rules in force:**
- Deploy to staging only.
- Production is not switched without the owner's explicit approval.
- No irreversible changes to production, user data, credentials or repository history.

## Checkpoint

- Git branch `checkpoint/pre-phase2` at commit `fe379d6` (pushed to GitHub), and local tag `checkpoint-pre-phase2`. The session can't push tags (HTTP 403), so the branch is the remote checkpoint.
- Restore with `git checkout checkpoint/pre-phase2` or `git revert` the Phase II commits.
- The latest staging database export is `backups/eureka-db-staging-20261122-181617.sql`. It is local only and gitignored. It was taken before migrations 0030–0032 were applied. A fresh export needs a valid Cloudflare token (see Blockers).

## Baseline, verified 2026-11-29

Verified from the repository, a local D1 database built from all 32 migrations, and the live staging API (`/api/stats`):

| Item | Previously reported | Verified | Notes |
| --- | --- | --- | --- |
| Subjects | 3 | 3 | |
| Courses | 24 | 24 | All 24 have content (staging `coursesWithContent: 24`) |
| Curriculum lesson slots | 1,156 | 1,156 | All 1,156 `lesson_plans` are linked to a lesson |
| Distinct lessons | 634 | 634 | 634 files in `content/lessons`; 634 published rows |
| Interactive simulations | 81 | 81 | Entries in `shared/activities.ts` |
| Formula references | 108 | 108 | 102 from `content/formulas.ts` plus 6 seeded by an early migration (ideal-gas-law, newtons-second-law, pythagorean-theorem, quadratic-formula, slope, velocity-constant-acceleration) |
| Practice questions | 2,616 | **2,944** | The earlier count missed the `short(...)` question type |
| With hints | 1,283 | **1,611** | |
| Without hints | 1,333 | 1,333 | Same in the source and the database |
| Automated tests | 87 passing | 87 | One was timing out on 2026-11-29 (see the test notes below) |
| Migrations | 32 | 32 | `0001`–`0032` |

The public site (`eureka-and-beyond.pages.dev`) is still the original version: 1 lesson, 6 formulas.

## Blockers

- **Source checks of tabulated data need web access approval.** WebFetch to physics.nist.gov was not approved (owner away, 2026-11-30). Phase 4 therefore checked data values from knowledge only, except 3 values. Continuation: approve web access, then check the list in docs/audit-2026-11/README.md "Open".
- (Resolved 2026-11-29: the owner supplied a new Cloudflare token; staging deploys and staging database access work again. The token is never written to files or commits.)

## Phases

| # | Phase | Status |
| --- | --- | --- |
| 1 | Checkpoint and baseline | Done (2026-11-29) |
| 2 | Remove standalone apps | Done (2026-11-29) |
| 2b | Owner requests: homepage fixes, formula library expansion | Done (2026-11-30), on staging |
| 3 | Hints for every question | Done (2026-11-30), on staging |
| 4 | Fresh academic audit | Done except source checks (blocked: web access approval), on staging |
| 5 | Simulation audit | Not started |
| 6 | UI/UX refinement | Not started |
| 7 | Responsive design | Not started |
| 8 | Accessibility | Not started |
| 9 | Student workflows | Not started |
| 10 | Security and privacy | Not started |
| 11 | Performance | Not started |
| 12 | SEO | Not started |
| 13 | Test expansion | Not started |
| 14 | Cleanup and documentation | Not started |
| 15 | Staging deployment and readiness report | Not started |

## Phase 2: standalone apps removed

- **Removed from the repository:**
  - `apps/` (120 files: the Tauri desktop project, the Capacitor Android project including the generated native Android project, shared launcher assets and icons, `app-config.json`, `prepare-web.mjs`)
  - `.github/workflows/apps.yml` (the only workflow)
  - `docs/APPS.md`
  - the app entries in `.gitignore`
- The site never had app download buttons or app references in its UI or code. A search of `src/`, `worker/`, `shared/` and `content/` found none. The root `package.json` never depended on app packages.
- **Preserved:**
  - All app code, in git history and on the `checkpoint/pre-phase2` branch.
  - The Android signing key, outside the repository at `/home/claude/app-signing/`. It was not deleted and was already given to the owner.
  - The GitHub Actions run history and artifacts. The repository has no GitHub Releases.
  - Untracked local build output, moved to `/home/claude/archive/` rather than deleted.
- No developer certificates were bought, and no PWA was added.
- Verified afterwards: `npm run typecheck`, `npm run build` and `content:check` all pass.

## Log

- 2026-11-29: Baseline verified; checkpoint branch pushed. The Cloudflare token was found to be invalid.
- 2026-11-29: Phase 2 done: the standalone apps were removed.
- 2026-11-29: New Cloudflare token received and verified on staging. An Owner password reset script was added (`scripts/reset-owner-password.mjs`).
- 2026-11-29: Homepage fixes requested by the owner, deployed to staging: signed-in visitors see "Go to your dashboard" instead of "Create a free account"; the algebra-to-calculus strip was removed; the empty band above the footer was closed.
- 2026-11-29: Formula library expansion started (owner request). Groundwork is committed: 63 topics (`shared/formula-topics.ts`), migration 0033 adds `formulas.topic`, the builder loads topic files from `content/formulas/` and validates slugs and topics, and the formula page groups by subject and topic with search. Eight helpers are writing about 750 new formulas, each in its own file; each formula is checked numerically and KaTeX-rendered before import.
- 2026-11-30: Formula library expansion finished and deployed to staging. 1,041 new formulas in eight topic files (`content/formulas/`), for 1,149 in total across 63 topics (mathematics 624, physics 350, chemistry 175, counted from the staging API). Every LaTeX string and all 2,814 variable symbols render in KaTeX. Each helper checked its formulas numerically (sympy/scipy/numpy scripts and reports in /home/claude/formula-work/, outside the repo); definitions and rule statements were checked by derivation, not numerically. 18 same-subject duplicates were removed when merging; deliberate physics/chemistry pairs (e.g. Avogadro, decay law, density) are kept so each subject's reference is complete. Staging check: `/api/formulas` returns 1,149, none without a topic.
- 2026-11-30: Formula page performance: "Expand all" was removed after it measured 8.6 s to render every formula at once; topics open in ≤0.31 s (largest topic, 375 px) and search shows 40 results at a time (0.21 s for a one-letter query). No horizontal overflow at 320, 375, 390 or 1440 px.
- 2026-11-30: Test fix: the migration idempotency test re-ran migration 0033 (an ALTER TABLE, not re-runnable by design). It now re-runs exactly the generated content migrations and also counts formulas. Its run time grew past the 30 s default because batch 0034 adds ~2,200 statements; it has a 180 s budget with the reason in a comment. 88/88 tests pass.
- 2026-11-30: Phase 3 part 1: hints written for all 1,333 questions that had none (eight helpers, one per course group, no shared files). Standard and tooling: /home/claude/hint-work/PROMPT.md and check-hints.mjs (outside the repo); `scripts/hints.py` now handles short-answer questions and has a `count` mode. Most new questions have two progressive hints, multi-step ones three. Helpers recomputed numeric answers as they went and found no wrong answer keys. Fixes made from their reports: the translations question now states its own translation; the galvanic-cell questions give both reduction potentials and the cell's E°; the Compton 180° solution uses 2.426 pm (key 4.85 unchanged, 4.86 within tolerance); the diverging-lens solution now explains the answer; a raw "K_max" option renders as math.
- 2026-11-30: Mechanical giveaway scan over all hints (final numeric answer, or the correct option's text, appearing in a hint): 32 flagged; 2 were real and rewritten (truck/mosquito third-law hint, which predated Phase II; the spectrum-order hint). The rest show an expression to evaluate or state the rule being tested, which the standard allows.
- 2026-11-30: Deployed to staging as migration 0035 (guarded UPDATEs: each applies only if the old value is unchanged). Staging: 2,944 practice questions, 0 without hints. 88/88 tests pass.
- (Superseded below.) Phase 3 part 2 covered the single-hint questions. Found during this work, scheduled for Phase 4: 125 plain-text strings in 79 lessons show raw math notation such as "K_a" (objectives, options); accepted short answers such as "a_n=5n+3" must not change.
- 2026-11-30: Phase 3 part 2: `scripts/hintsets.py` parses every practice call (including multi-line ones; it finds all 2,944) and replaces whole hint lists only if they still match the dumped old list. It found 1,461 single-hint questions. Eight helpers reviewed every one against /home/claude/hint-work/PROMPT2.md (progressive two or three hints, keep good existing wording, one hint only for pure recall). Result: 55 one-hint (all deliberate recall items), 2,722 two-hint, 167 three-hint questions. Existing hints rewritten because they gave the answer away or nearly did: about 35 (listed in the helpers' reports in /home/claude/hint-work/*-review-report.md). No existing hint was found to be factually wrong; no answer key was found wrong.
- 2026-11-30: Self-contained questions: practice questions also appear in review sessions away from their lesson. 92 prompts in 76 lessons that relied on the previous question or a worked example ("For that stone…", "In the example…", "the parking rates in the lesson") now state their own givens; 33 hints that pointed back were reworded. Answers, accepted answers, tolerances and solutions were unchanged (compared by script) and every answer was recomputed from the new prompt. Also fixed earlier in the day: the rectangle-area hint that revealed the next question's answer, the marble-ratio and satellite-orbit questions, the ladder related-rates question and the Cu₂S coupled-reaction question (now gives both step ΔG° values; answer −213.9 kJ unchanged).
- 2026-11-30: Second giveaway scan (now over all questions via hintsets.py): 33 flagged; 1 real (fractions-decimals-percents: the last hint did every conversion) rewritten; the rest state the rule being tested or show an expression to evaluate. A raw "K_w" in a hint now renders as math.
- 2026-11-30: Deployed as migration 0036 (guarded updates). Staging matches the source exactly: 2,944 questions; 55 / 2,722 / 167 with one / two / three hints; none without. 88/88 tests pass. KaTeX: 19,562 math segments, 0 problems.
- Note for the final report: hints were written and reviewed by AI helpers working to a written standard, with mechanical checks (KaTeX, giveaway scan, answer recomputation). They have not been reviewed by a human teacher; a sample review by a teacher is recommended before production.
- 2026-11-30: Phase 4 (academic audit) done for all 634 lessons; summary in docs/audit-2026-11/README.md, per-group reports and evidence logs alongside. 2,944 questions solved independently; 1 wrong answer key (fixed); ~214 helper fixes (mostly notation display) + 19 coordinator fixes; 62 items for teacher review. Source checks blocked (see Blockers). Grader now accepts equivalent short-answer forms (tests added); example notes render math; content files are now type-checked by `npm run typecheck` (it caught a mis-ordered argument during this work). Deployed as migration 0037 (first attempt hit a Cloudflare internal error before applying; the retry applied it; verified on staging). 89/89 tests pass.
- 2026-11-30 20:56 CT: **Production switched to the new version, on the owner's explicit request** ("gimme the public site"; chose "Go live right now" over waiting for the simulation audit). Built from a clean worktree of commit 6176d5e (identical to staging; the in-progress Phase 5 sim edits were not included). Typecheck and 89/89 tests passed in that worktree first. The production database was backed up before migrating (backups/eureka-db-20261130-205635.sql, 34 KB: it held only the original seeded content and no user tables), then migrations 0004–0037 applied. Smoke test: /, /courses, /formulas, a lesson with its simulation and practice, at 375 and 1440 px: no console errors, no horizontal overflow; /api/formulas returns 1,149. Production has no X-Robots-Tag (indexable); staging keeps noindex.
- Production follow-ups: (1) email is not configured (no RESEND_API_KEY / EMAIL_FROM secrets), so sign-up is closed with a clear message and all lessons work without an account; the owner needs a Resend key and a sending address to open accounts. (2) There is no Owner account on production yet. (3) robots.txt and sitemap.xml fall through to the app's HTML (Phase 12). (4) Phase 5 simulation fixes ship in a later update.
- Rollback: Cloudflare Pages → eureka-and-beyond → Deployments → previous production deployment → "Rollback to this deployment". The database migrations are additive; to restore the old database exactly, import the backup above into a fresh D1 database.
- 2026-11-30 21:25 CT: **Accounts without email** (owner has no domain, so no email delivery). Owner chose username accounts with recovery codes over a Gmail-sender workaround or keeping sign-up closed. Migration 0038 adds `username` and a PBKDF2-hashed recovery code; username accounts keep a reserved `@accounts.invalid` placeholder in the required email column, which is never mailed and can't be used to sign in. Sign-in accepts username or email; `/api/auth/recover` resets a password with the code (signs out all sessions, issues a new code); signed-in users can replace their code after confirming their password. Sites with email keep the email flow (staging still does). Tests cover both modes (89/89 pass). Deployed to staging and production (production backed up first: backups/eureka-db-20261130-212345.sql).
- 2026-11-30: Owner account created on production with `scripts/create-owner.mjs` (username Creator_Sid); sign-in and the admin console verified, test session signed out. The temporary password and recovery code were given to the owner once and not stored anywhere.
- Follow-up for Phase 10: the privacy policy still describes collecting email addresses; update it to say username accounts store no email.
- 2026-12-02: Phase 9 (student workflows) done; see commit cbc57a6. Dashboard numbers fixed (questions solved + first-try instead of attempt accuracy; completions counted across all courses; 'Up next'), username-account wording, export and privacy policy fixed. Browser journey (scripts/e2e/student_journey.py) passes all 11 steps at 375 and 1440 px locally; 90/90 tests pass.
- 2026-12-02: **Site moved to https://eurekastem.pages.dev** (owner request). A .pages.dev name can't be renamed, so a new Pages project `eurekastem` was created with the same D1 databases (no data moved; production backed up first). Staging is https://staging.eurekastem.pages.dev (still noindex). The old project `eureka-and-beyond` now serves only 301 redirects (path kept) to the new address for both production and staging. Rollback: the old project's previous deployments are still listed in Cloudflare and can be restored.
- 2026-12-02 20:45 CT: **Moved to Cloudflare Workers: https://eurekastem.siddharthsureshh.workers.dev** (staging: https://eurekastem-staging.siddharthsureshh.workers.dev, noindex). Reason: the school's Cisco Umbrella domain list blocks `*.pages.dev` (owner's screenshot); a test page on `*.workers.dev` loaded on the school laptop. Same code and databases (production backed up first); `functions/` removed, `wrangler.jsonc` is now a Worker config with static assets (`run_worker_first: /api/*`, SPA fallback); `_headers` (CSP etc.) still applies; staging adds `X-Robots-Tag: noindex` at deploy. Checks: local `wrangler dev` + the 11-step student journey; 90/90 tests; production pages, API and 1,149 formulas respond. All four old `pages.dev` addresses (eurekastem and eureka-and-beyond, production and staging) and the test Worker `eureka-and-beyond` 301-redirect to the matching path. The Cloudflare token was replaced by the owner (now includes Workers Scripts: Edit); never stored in files.
- 2026-12-02 21:00 CT: Enroll button removed (courses join "My courses" when a lesson is opened; "Remove from my courses" on that page); course progress counts available lessons, not planned ones. Equations now scale to fit their box (min 50%) and stack \quad-separated formulas on narrow screens; at 375 px, 13 formula cards and a few worked-example lines still scroll (to finish). Not yet deployed: the Experiments build is in progress.
- **In progress: an Experiment for every lesson.** 357 of 634 lessons had none (138 physics/chemistry, 219 math). Eleven helpers (groups p1–p4, c1–c3, m1–m4; brief in /home/claude/newsims/PROMPT.md, lesson lists in /home/claude/newsims/*.txt) build new sims in src/components/sims/groups/, register them in reg-<group>.tsx and shared/activity-groups/<group>.ts, and append activity blocks to their lessons. Each writes /home/claude/newsims/<group>-report.md. If stopped by a usage limit, resume each helper; then typecheck, content:check, tests, visual check, deploy staging → production.

## Planned for next week (owner decision, 2026-12-03): a separate lesson for every course slot

**Why:** lessons are shared between courses, which confuses students. Example: in AP Precalculus, "Semi-log plots" opens the shared lesson titled "Logarithmic scales and modeling data", right after a similar-looking lesson, so it feels like being sent back.

**Measured 2026-12-03 on the live site:** 1,156 lesson listings across 24 courses, all with real content, but only 634 distinct lessons; 352 of them appear in 2+ courses (for example algebra-readiness, algebra-1 and algebra-1-honors share "Variables and expressions"). In the outlines, 97 slots show a different title from the lesson they open (for example precalculus "Radian and degree measure" opens "Arc length and radian measure"). No lesson appears twice in the same course.

**The job:** every slot gets its own lesson, written for that course and level (honors and AP versions go deeper, not copies), titled exactly as the slot. That's about 522 new lessons (1,156 − 634) with the same standards as the existing ones:
- explanation and worked examples
- 4 or more practice questions with progressive hints
- an Experiment
- independent answer checking, the KaTeX check and the giveaway scan

Database ids depend on positions, so this needs new lesson slugs and outline changes, not edits to the shared lessons; existing student progress stays attached to the lessons it was recorded on.

**Also next week (owner, 2026-12-03):**
- **Experiments for every lesson.** Paused, not finished: 357 lessons had none when this started (138 physics/chemistry, 219 math). Eleven helpers got partway before usage limits; their unfinished work is in the working copy only (not committed, not deployed): src/components/sims/groups/, shared/activity-groups/, tests/sims-*.test.ts, and activity blocks appended to some lessons. Brief: /home/claude/newsims/PROMPT.md; lists: /home/claude/newsims/<group>.txt. Resume each helper, then review everything before deploying. The new separate lessons need Experiments too, so plan the two together.
- **More in-depth explanations.** Lessons should explain more: deeper reasoning (why, not just how), more worked examples (including harder ones), common mistakes, and connections to the next topics. Apply to existing lessons and to the new ones; honors and AP go deeper still.

- 2026-12-09: **Moved to a new Cloudflare account** (owner request; account name `eureka-and-beyond`, so the address no longer contains the owner's name). Live: https://www.eureka-and-beyond.workers.dev; staging: https://staging.eureka-and-beyond.workers.dev (noindex). Both databases were exported from the old account first (backups/move-prod-20261209-184410.sql, backups/move-staging-20261209-184410.sql) and imported into new databases. The export created `standards_frameworks` after a table that references it, so that table was moved to the top of the import files. Verified: pages and API respond, 1,149 formulas, owner account present. Deployed from a clean worktree, so the unfinished Experiment work was not included. Every old address (the old account's workers.dev names, plus all four pages.dev addresses) now 301-redirects to the same path on the new site. The old account's databases are kept untouched as a fallback.

## 2026-12-10: Experiments done

Every lesson (634 of 634) now has an Experiment, live on production and staging (migrations 0039 and 0040, about 250 new sims). Known rough edges: on phones, some calculus sim graph captions overlap (sign-charts, de-models) and some long formula boxes scroll sideways; in the editor, derivative-rules and series-tests list every option in one dropdown. Next: a separate lesson for every course slot, and deeper explanations.
