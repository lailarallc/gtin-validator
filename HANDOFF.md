# Handoff

## Current State
**Phase:** Live; no open pull requests. Waiting on Pillow 13.1.0 (see Next below)
**Branch:** main (auto-deploys to Fly.io after its pre-deploy tests pass)
**CI:** green except `audit`, which stays red until Pillow 13.1.0 (CVE-2026-137940; DECISIONS 2026-12-23)
**Live URL:** https://gtin.lailarallc.com

## 2026-12-23 — 2027 refresh pass

**What changed:** The page opens on the sample report. New colors and heading font, shared tab icon, new header and footer, a "Counted" headline, a first-person line and a closing "How to Check These Figures" section. The contact line now reads "Describe it in writing. I reply within one business day." The PDF report uses the new colors.

**Why:** Owner's 2027 refresh plan. No rule in `gtin_core.py` changed, and `test_golden.py` passes unchanged.

**State:** 112 tests pass, ruff and eslint clean, frontend builds. Checked at 1440 and 375: no sideways scroll; the phone page is 11,454px, down from 22,934px.

**Next:** PDF headings still use Playfair Display; fix in the shared palette package, then re-vendor `brand_fonts/`. Pillow 13.1.0 on or after 2027-01-02, as before.

## 2026-12-23 13:55 — /wrap: Docker text, PDF report input

**Started from:** Docker was uninstalled from the owner's PC, and Pillow 13.0.0 had an open alert.

**Did:** PR 29: local steps no longer use Docker. PR 31: the PDF report prints input values as plain text. All seven places in `pdf_report.py` that print an input value go through `escape()` (listed in DECISIONS 2026-12-23), with a new test, `test_pdf_report_prints_input_as_plain_text`.

**State:** both merged and deployed. Reports made on the live site print input as typed, and the health check returned ok.

**Next:** on or after 2027-01-02, raise Pillow to 13.1.0 in its own PR. If it is late, wait for it. Next /improve 2027-01-13.

## 2026-12-16 — Batch /improve pass (not merged)

**Branch:** `claude/improve-2026-12-16`, worktree `C:/Users/mssha/projects/published/gtin-validator-improve-2026-12-16`. Local commits only; not pushed, merged or deployed.

**Did:** Duplicate detection made linear and DUPLICATE messages capped at 10 rows (10,000 identical GTINs: 42 s / ~590 MB of messages before, 0.22 s / 3.8 MB after). Non-ASCII digits now NON_NUMERIC (superscript 500 and Arabic-Indic false "valid" fixed). fly.toml sets ENVIRONMENT=production; openapi_url also off in production. eslint errors in api.ts fixed. README URLs, client-mode.yml labels/secret hint, setup-flyctl SHA pin. 7 new tests. ce-code-review: 0 findings on the new code at anchor 75+; 3 test suggestions applied; 5 pre-existing items deferred (see PLAN.md Out of scope). gitleaks: no leaks in full history or the tree.

**Tests:** core 75 -> 80 passed, API 25 -> 27 passed, client-mode 4 passed, ruff and mypy clean, frontend build ok, canonical drift clean.

**Needs you:**
1. Merge + deploy: say "merge it". main auto-deploys; fly.toml (docs off) and the flyctl pin reach production on merge. After deploy, check https://gtin.lailarallc.com/api/docs and /openapi.json no longer return the docs/schema.
2. Cost section "warning items" (7 on the sample) vs summary Warnings (4): rework cost counts warnings on rows that are also critical. Recommend: count only non-critical warning rows, so the two match (lowers the sample's rework estimate). Your ruling; it moves a dollar figure.
3. Rate limiter likely keys on the Fly proxy IP (one shared 10/min bucket). Recommend: log request.client.host and the Fly-Client-IP / CF-Connecting-IP headers once in production, then key on Fly-Client-IP. Needs a production look.
4. LICENSE copyright says MsShawnP. Recommend: Lailara LLC, if that's the owner of record. A name; your call.
5. engagement-template: fix client-mode.yml at the source (v0.2.1 labels, repo-level secret hint, MsShawnP install URL) and re-vendor.

**Next:** After merge, the deferred P2 items in PLAN.md Out of scope. Next /improve 2027-01-13.

## 2026-12-06 21:30 — /wrap: unsourced claims, retailer names, kit removal (batch rulings)

**Started from:** Job 5: remove the kit and the $950 Snapshot offers; restore the full report for uploaded files.

**Did:** PR 18 (merged and deployed tonight by Shawn) undid PR 16 "Free app limit" (5e11aec): pasted and uploaded files get the same full report, token and downloads as the sample (`_run_summary` and SummaryResponse removed; 10/min limiter kept). Every kit mention removed (results cards, hero, meta/og, PDF footer). Each Snapshot offer replaced with "Send me your product file and the retailer you are setting up with, and I will write back with the first error I find. No call." linked to lailarallc.com/contact. Hero now says results are held in memory for up to 30 minutes. DECISIONS 2026-12-06 supersedes 2026-10-07. 100 tests pass.

**State:** main has PR 18. Local branch `fix/remove-kit-snapshot` deleted, worktree removed. The kit page on lailarallc.com and its Payhip listing are Shawn's to handle (other repos).

**Next:** Two eslint errors (preserve-caught-error, api.ts lines 25 and 79) on unchanged lines; CI does not run eslint. Next /improve due 2026-12-22.

## 2026-11-06 — Wrap of the free-app-limit build session

**Started from:** The 2026-10-07 build session (PR #16), left open after the PR was opened.

**Did:** Kit v1.0.1 tag: checked before pushing and found Shawn had already pushed it on `fa3d3a5`; the release run succeeded and `GTIN-Validator-Kit.html` is published, so nothing was pushed from here. Pulled `main` (fast-forward only) in gtin-validator (switched off `free-app-limit` first), lailara-website (`reference/lailara-website/site`), and gtin-validator-kit. Stopped the local preview servers. No code changes.

**State:** main at ef1b840 (Fly scale-to-zero), clean. The local `free-app-limit` branch still exists; it was squash-merged as #16, so `git branch -d` refuses it and it needs `-D`. Not deleted.

**Next:** Optional: `git branch -D free-app-limit`. Next `/improve` due 2026-12-22. The 2026-09-23 audit findings (quadratic duplicate detection / OOM risk, `ENVIRONMENT=production` unset so `/api/docs` is live, non-ASCII digit 500, rate limiter keyed on the proxy IP) are still open.

---

## 2026-10-09 — Launch moved up; PR #16 and PR #17 merged

**What changed:** Shawn moved the kit launch up from 2026-10-16 to today. In order: the kit page (lailara-website #2) merged and verified live, the Payhip product switched from Unlisted to Visible, then PR #16 squash-merged (5e11aec).

**Live check after the 5e11aec deploy:** an own-data paste of 3 GTINs returned only `{ summary, score }` with no token, and the page showed the score, counts, and kit CTA. The sample returned the full report with a token (46 rows). The kit CTA's link (`?source=gtin-free`) loads the kit page, whose Buy link goes to https://payhip.com/b/orFhW. The Snapshot link loads /snapshot.

**Paste fix (PR #17, 46137e2):** GTINs pasted on one line were validated as one long, invalid GTIN. `split_gtin_entries` in gtin_core.py now splits pasted entries on line breaks, tabs, commas, and semicolons, and on spaces only when a part has 7+ digits, so a printed `0 36000 29145 2` stays one GTIN. Only `/api/validate` uses it; uploads are unchanged. Live: `036000291452 036000291453, 12345` on one line gives 3 GTINs, 2 critical.

**Also:** two NUL bytes in the 2026-10-07 entry made git treat this file as binary; they now read U+0000, and the file is stored with LF line endings like the rest of the repo.

**Next:** Nothing open for the free app. The kit (gtin-validator-kit) has the same paste box, still split on line breaks only; not changed.

---

## 2026-10-07 — Free app limit (launch Fri 2026-10-16)

**Started from:** Clean main. Task: limit the free app to score + counts for own data, keep the full report for the sample, point results at the GTIN Validator Kit.

**Did (one commit per step, see PLAN.md):**
1. Server: own-data `/api/validate` + `/api/validate/upload` return `{ summary, score }` only, no cache, no token. New `POST /api/sample/validate` returns the full report + token. Report/completeness endpoints 404 on any non-sample token. Rate limit (10/min) on all three, verified 11th call → 429.
2. Frontend: own-data results show ScoreCard + SummaryStats + kit CTA (critical / warnings-only / clean variants). Sample keeps the full report and email-gated downloads, with a sample CTA. Removed "free read" lines and `/services` links. Fixed `a.btn-primary` text going navy-on-navy on hover in the CTA.
3. Page copy: meta/og description, hero subtitle, "What you'll need" card.
4. Sample PDF: ● → •, ✓/✗ → PASS/FAIL, new closing paragraph. Also "unit → case" → "unit-to-case" in check names (fonts lack U+2192; gtin_core.py untouched). Extracted text has no U+25CF, U+2713, U+2717, or U+0000.
5. DECISIONS.md entry (summary-only, server-enforced), this handoff, PR opened.

**Didn't work / watch for:** A missing glyph extracts as `U+0000`, not as the character, so a text check that only looks for the original code points misses it. The PDF glyph check is a manual pypdf script, not a CI test (pypdf isn't a project dependency).

**State:** PR open on `free-app-limit`, not merged. `test_golden.py` unchanged and passing. Completeness endpoint now only reachable with a sample token, which returns 400 (sample has no product columns) — same as before for the sample; frontend never called it.

**Next:** On launch day (2026-10-16), once the kit is on Payhip and lailarallc.com/kits/gtin-validator is live: merge the PR, confirm the Fly deploy matches HEAD, then on the live site run one own-data paste and one sample run and check the kit links resolve.

---

## 2026-09-02 — Remove stale render.yaml + correct hosting refs

**Started from:** Fully-maintained project on main. Task: delete the orphaned `render.yaml` (dead config from the org migration — deploys run via CI, not Render).

**Did:** Verified real deploy path is `.github/workflows/fly-deploy.yml` (Fly.io) and that no CI workflow references `render.yaml`. `git rm render.yaml` (3b1059a), pushed, watched all 4 workflows go green. Separate commit (6ee384c): corrected stale "Render free tier" hosting line in CLAUDE.md → Fly.io, and fixed the `project_live_url` memory record + MEMORY.md index (Render → Fly.io). Prose files (README, PLAN, AUDIT, DECISIONS, docs/solutions) still carry historical "Render" mentions — deliberately out of scope this session.

**State:** render.yaml gone, main green on all 4 workflows, both commits pushed. CLAUDE.md + memory now say Fly.io (app `gtin-validator`/iad, https://gtin.lailarallc.com). No code touched — config/docs only.

**Next:** No feature work planned. Optional: sweep remaining prose files (README, PLAN, AUDIT, DECISIONS, docs/solutions) for stale Render references. Overdue maintenance: `/improve` (was due 2026-06-22) and dep audit (was due 2026-07-22) — both overdue, run when convenient.

---

## 2026-05-22 — Code review fix + dep audit + compound

**Started from:** /improve pass complete, but rate limiting implementation was non-functional.

**Did:** Fixed all 7 `/ce:code-review` findings (shared limiter module, SlowAPIMiddleware, type annotations, fillna filter, 429 in OpenAPI). Ran dep audit (0 vulnerabilities). Ran `/ce:compound` to document the rate limiting bug in `docs/solutions/integration-issues/`. Added `docs/solutions/` to CLAUDE.md.

**State:** 83 tests pass, ruff clean, mypy clean. All health tracker columns filled. Rate limiting functional. Pushed to main.

**Next:** No feature work planned. Next /improve due 2026-06-22, next dep audit due 2026-07-22.

---

## 2026-05-22 — Improvement pass

**Started from:** All planned work complete, PR #12 merged, deployed. No remaining tasks.

**Did:** Full `/improve` pass with security + correctness reviews. Fixed file upload row number bug, added security headers + rate limiting + non-root Docker user, tightened CORS, conditional API docs, full UUID cache tokens, expanded .gitignore, created FAILURES.md, deleted 7 stale branches, reconciled health tracker across all project directories.

**State:** 83 tests pass, ruff clean, mypy clean. New dep: slowapi. Health tracker now covers Active, Published, Reference, and Archived sections.

**Next:** Run dep audit (pip-audit + npm audit) to fill tracker column. Consider /ce:code-review. No feature work planned.

---

## 2026-05-16 — Audit v2 + Prospect-Readiness Fixes

**Started from:** Project shipped and stable post-migration. Preparing to show to a prospect.

**Did:**
- Full 4-phase audit (AUDIT.md) focused on prospect-demo readiness
- Implemented 7 fixes: page title + meta/OG tags, download error handling, error message sanitization, empty-paste feedback, filename sanitization, async/sync fix, API timeout
- All verified (tests, lint, typecheck, browser). PR #12 created.

**State:** PR #12 ready to merge. AUDIT.md and PLAN.md updated. No known bugs.

**Next:** Merge PR #12, verify live site after deploy, warm Render 2 min before prospect call.

## 2026-05-16 16:45 — Final checkpoint

**What changed:** Audit v2 complete, all 7 prospect-demo fixes in PR #12, ready to merge and demo.

**Why:** Session wrapped — all planned work done, PR created and pushed, tag `v2.0-audit-complete` applied.

**State:** PR #12 open and pushed. AUDIT.md (4 phases), PLAN.md (all tasks checked), DECISIONS.md (error message policy added), HANDOFF.md all current. No bugs, no loose ends.

**Next:** Merge PR #12, verify live deploy, warm Render before prospect call.

---

## Prior Session — 2026-05-15

1. Full migration from Streamlit to FastAPI + React (PR #6, squash-merged)
2. Fixed mypy CI failure (PR #7), consolidated PDF rendering (PR #6)
3. All 10 v1 audit goals complete, deployed to Render
4. UI polish: aligned download card buttons (PR #9), shortened button label (PR #10)

## 2026-12-18 12:17

**What changed:** Cost section counts only non-critical rows as warnings: sample 7 to 4, estimate $4,450-$14,250 to $4,300-$14,100.

**Why:** It now matches the summary. Owner approved 2026-12-18 (NEEDS-YOU #124, #133).

**State:** 108 tests pass locally. Merge redeploys gtin.lailarallc.com with the public API docs off.

**Next:** Rate limiter: log client IP headers once, then key on Fly-Client-IP. LICENSE holder is still MsShawnP.

---

## 2026-12-20 10:53

**What changed:** Each visitor gets their own rate limit, the deploy waits for tests, and the LICENSE holder is Lailara LLC

**Why:** Everyone shared one 10-a-minute limit because the app saw only Fly's proxy address (NEEDS-YOU #124, #133, #144).

**State:** 3 new limiter tests; 111 pass, and two of the new ones fail on the old code. Fly-Client-IP is the key; behind Cloudflare it is the visitor address Cloudflare reports (DECISIONS 2026-12-20).

**Next:** Nothing open from this change.

---

## 2026-12-21 13:22

**What changed:** Build tools updated within their current major versions; read-only workflow tokens.

**Why:** OPEN-ITEMS #75: Dependabot and code-scan alerts.

**State:** npm audit finds 0. The new build matches the old one pixel for pixel at 1440 and 375. Lint passes. Nothing visitors see changed.

**Next:** Nothing open from this change.

---
