# Decisions Log

## 2026-12-23: The PDF report prints input values as plain text

**Decision:** Every value that comes from the visitor, or a message that can quote one, goes through `escape()` before it reaches a ReportLab `Paragraph`.

**Why:** `Paragraph` reads its text as markup, so input containing `<`, `>` or `&` would not print as typed.

**Scope:** the seven places in `pdf_report.py`: company name, check detail, raw input in the row list, raw input in the row heading, issue message, issue recommendation, and the recommendation text in the recommendations section.

**Do not:** add a visitor value to a `Paragraph` without `escape()`. A new field in the report needs a line in `test_pdf_report_prints_input_as_plain_text`.

## 2026-12-23: The Pillow alert stays open until 13.1.0 (owner)

**Decision:** CVE-2026-137940 (Pillow 13.0.0) is fixed by raising Pillow to 13.1.0, on or after 2027-01-02, in its own PR.

**Why:** 13.1.0 is the release that fixes it. The app does not open images that visitors upload.

**Do not:** dismiss the alert, or add an ignore to the `audit` job to turn it green.

## 2026-12-16: DUPLICATE messages name at most 10 other rows

**Decision:** Each DUPLICATE issue lists up to 10 other row numbers, then "and N more". Row numbers are collected in one pass.

**Why:** Listing every other row made validate_batch quadratic in time and message size: 10,000 identical GTINs took 42 s and built ~590 MB of text, enough to OOM the 512 MB Fly VM from one request. Now 0.22 s and 3.8 MB. The count ("appears N times") is unchanged; the CSV and PDF reports carry the same message.

**Do not:** build a per-row message whose length grows with the batch size. Any message that lists other rows must cap the list (DUPLICATE_ROWS_SHOWN in gtin_core.py).

## 2026-12-16: GTINs must be ASCII digits

**Decision:** The numeric check is `isascii() and isdigit()`. Anything else is NON_NUMERIC (critical).

**Why:** `isdigit()` alone accepted superscript digits (int() then raised, a 500) and other scripts' digits (Arabic-Indic and full-width digits passed as valid GTINs). GS1 GTINs are 0-9 only. `split_gtin_entries` still uses `isdigit()` for its split heuristic; that only affects tokenizing, and validation then rejects the entry.

## 2026-12-16: ENVIRONMENT=production is set in fly.toml; openapi.json is also off

**Decision:** fly.toml `[env]` sets ENVIRONMENT=production. backend/main.py turns off openapi_url in production too, not just docs and redoc.

**Why:** The 2026-05-22 decision was inert: nothing set the variable, and on 2026-12-16 the live /api/docs and /openapi.json both returned 200. fly.toml over a Fly secret because it is not secret and lives with the deploy config. A test parses fly.toml so removing the block fails CI. Takes effect on the next deploy.

## 2026-12-16: Safe defaults taken for the owner (batch /improve)

- **Cost section warning count left as is.** estimate_cost_of_inaction counts warnings on rows that are also critical (7 on the sample) while the summary's Warnings excludes them (4). Changing either moves the dollar estimate or its label; logged under Needs you.
- **LICENSE copyright holder (MsShawnP) left as is.** A name; owner's call.
- **Not merged, pushed or deployed.** The fly.toml and fly-deploy.yml changes reach production on merge (main auto-deploys).
- **client-mode.yml fixed in this copy only.** The source fix belongs in engagement-template. The install URL still points at MsShawnP/lailara-engagement (works via GitHub's redirect); left for the source fix.
- **setup-flyctl pinned to the same SHA (1.6) as cost-of-saying-yes** (NEEDS-YOU #23, 2026-12-12). Reviewer confirmed the SHA matches tag 1.6.

## 2026-12-06: Own data gets the full report again; the kit is gone

**Decision (owner):** The GTIN Validator Kit is not for sale. Every mention of it is removed from the app, page copy and PDF. Own data (paste or upload) gets the same full report as the sample: rows, analysis sections, token, and CSV/PDF downloads behind the same email form. This reverses the 2026-10-07 entry below (PR #16, `5e11aec`). Each $950 Snapshot offer is replaced by one line linked to https://lailarallc.com/contact: "Send me your product file and the retailer you are setting up with, and I will write back with the first error I find. No call."

**Kept from PR #16:** the 10/min rate limit on all three validate endpoints, and `POST /api/sample/validate`.

**Consequence:** own-data results and file contents are cached in memory for up to 30 minutes (TTL 1800 s, max 100 entries), as before PR #16. The hero copy says so.

**Do not:** reintroduce a paid-product link or a summary-only path without the owner's word.

## 2026-10-07 (superseded 2026-12-06): Own-data results are summary-only; the server enforces it

**Decision:** The free app returns only `{ summary, score }` for the user's own data (paste or upload). Row-level detail, the analysis sections, and the CSV/PDF downloads exist only for the sample, via `POST /api/sample/validate`. The full report for your own file is the GTIN Validator Kit.

**Why:** The free app is the funnel to the GTIN Validator Kit. Hiding detail in the UI isn't a limit: anyone could read the JSON or call the report endpoints. So the server never builds or caches detail for own data.

**How it's enforced:** `/api/validate` and `/api/validate/upload` return `SummaryResponse`, store nothing in the cache, and issue no token. Only `/api/sample/validate` stores a result and issues a token, so the report and completeness endpoints can only ever serve the sample. Any other token returns 404 ("Validation result expired or not found."). `tests_api.py` locks the exact own-data keys and the 404.

**Scope:** `backend/routes/validate.py`, `backend/schemas/responses.py`, the frontend results screens. `gtin_core.py` is unchanged; the engine computes the same full result and the route discards everything but summary and score.

**Do not:** Return a token, `results`, or any other `ValidationResponse` field from an own-data endpoint, or cache own-data results, even to support a "nicer" feature. Gate by not producing the data, not by hiding it in the UI.

## 2026-09-02: Hosting is Fly.io; Render is retired

**Decision:** gtin-validator is hosted on Fly.io. Render is retired.

**Why:** Migrated off Render during the org migration. Deploys run through `.github/workflows/fly-deploy.yml` (Fly.io, app `gtin-validator`, region `iad`). Render was verified empty and `render.yaml` was orphaned dead config, so it was removed.

**Scope:** Deployment/hosting for gtin-validator. Live URL `https://gtin.lailarallc.com`. (Note: some older decisions and prose files above/elsewhere still reference "Render free tier" as historical rationale — that context predates this migration.)

**Do not:** Re-add `render.yaml` or reintroduce Render references as live config. Stale `onrender.com` mentions in prose files are historical, not current deployment.

## 2026-05-22: Use shared module pattern for cross-file framework singletons

**Decision:** Any framework object that must be the same instance across modules (Limiter, metrics collectors, etc.) lives in its own module and is imported everywhere.

**Why:** Creating separate instances of slowapi Limiter in different files caused rate limiting to silently fail. The decorators used an orphan instance disconnected from the app. slowapi gives zero feedback when misconfigured.

**Scope:** `backend/limiter.py` is the canonical example. Apply the same pattern to any future cross-cutting concern that requires a single shared instance.

**Do not:** Instantiate framework singletons locally in route files. If you see `Limiter(...)` in a routes file, it's wrong.

## 2026-05-22: Disable Swagger/ReDoc in production via ENVIRONMENT env var

**Decision:** Conditionally disable `/api/docs` and `/api/redoc` when `ENVIRONMENT=production`.

**Why:** API docs expose the full endpoint schema to anyone. Useful in dev, unnecessary risk in production.

**Scope:** `backend/main.py` — `docs_url` and `redoc_url` set to `None` when `ENVIRONMENT=production`.

**Do not:** Use a separate config file or settings module for this — a single env var check is sufficient for this project's scale.

## 2026-05-22: Use slowapi for rate limiting at 10 req/min per IP

**Decision:** Add slowapi rate limiting to the validate and upload endpoints at 10 requests/minute per IP address.

**Why:** Validate and upload endpoints are CPU-intensive (parsing files, running validation on up to 10K GTINs). On Render free tier, unbounded requests could exhaust the instance.

**Scope:** `/api/validate` and `/api/validate/upload` endpoints.

**Do not:** Move rate limiting to nginx/reverse proxy level — Render free tier doesn't support custom nginx config.

## 2026-05-15: Migrate from Streamlit to FastAPI + React

**Decision:** Replace the Streamlit UI entirely with a React 19 + TypeScript SPA backed by a FastAPI API. Core validation engine (`gtin_core.py`) stays unchanged.

**Why:** Streamlit's rerun model causes full-page reloads on every interaction, slow initial load, and clunky UX. For a portfolio piece targeting operations teams, the UI needs to feel professional and responsive.

**Alternatives considered:**
- **Gradio** — same rerun model problem as Streamlit
- **Keep Streamlit, optimize** — fundamental architecture limitation, not a tuning problem
- **Incremental migration** — rejected in favor of clean replacement since the core engine is decoupled

**Key sub-decisions:**
- **No component library** (MUI, Chakra) — the existing design is distinctive, a library would fight it and add 200KB+ bundle weight. CSS Modules with custom property tokens instead.
- **No router** — single-page tool with phase-based rendering (idle → loading → results), not a multi-page app.
- **useReducer over Redux/Zustand** — 8 state variables, linear workflow, no global store needed.
- **Scroll-spy sidebar over tabs** — 10 analysis sections are too many for tabs. IntersectionObserver highlights active section as user scrolls.
- **Single deploy** — FastAPI serves both API and SPA static files from one Docker container on Render free tier.
- **In-memory cache** — dict with 30-min TTL for validation results, keyed by UUID token. Report downloads use the token to avoid re-validation.

## 2026-05-15: Consolidate PDF rendering functions

**Decision:** Merge `render_group_with_continuation` and `render_multi_issue_group` into a single `render_item_group` function with optional `recommendation_text` parameter.

**Why:** ~80 lines of near-identical pagination logic. One function handles both cases with a conditional header height.

## 2026-05-16: Never expose raw exceptions in API error responses

**Decision:** Backend error handlers must return user-friendly messages to the client. Raw Python exceptions (`str(exc)`, `f"...{exc}"`) must not appear in HTTPException detail strings.

**Why:** A prospect uploading a malformed file saw Python stack traces in the UI error banner, undermining credibility. Friendly messages for the client; full details logged server-side.

**Scope:** All backend error handlers in `backend/routes/`.

**Do not:** Use `f"...{exc}"` or `str(exc)` in HTTPException detail messages. Log the real exception with `logger.error()` or let it propagate to FastAPI's default 500 handler.

## 2026-12-20 — The rate limiter keys on the visitor, not the proxy

- **Decision:** `backend/limiter.py` keys on `Fly-Client-IP`. When that address is one of Cloudflare's, it keys on `CF-Connecting-IP` instead.
- **Why:** The socket address is Fly's proxy, so every visitor shared one 10-a-minute limit. gtin.lailarallc.com goes through Cloudflare, so `Fly-Client-IP` alone would still group visitors by Cloudflare address.
- **For review:** Shawn asked for `Fly-Client-IP`. The Cloudflare step was added because the header alone doesn't separate visitors on the public address.
- **Do not:** Trust `CF-Connecting-IP` without the Cloudflare check. Anyone calling gtin-validator.fly.dev directly could forge it and dodge the limit.
- **Upkeep:** The Cloudflare ranges are a copy of https://www.cloudflare.com/ips/. If one is missing, its visitors share a limit; nothing breaks.

## 2026-12-23 — Sample on arrival; 2027 look

- **Decision:** the page loads the sample report on arrival (one `POST /api/sample/validate` per page load), with a "Check Your Own GTINs" button above it.
- **Alternatives:** (a) a static picture of the report on the landing screen. Rejected: it would be a copy that drifts from the tool. (b) Sample results built into the frontend bundle. Rejected: two sources for the same figures.
- **Why:** a visitor sees what the validator returns before deciding to upload. The call counts against that visitor's 10-a-minute limit like any other; if it fails, the upload screen shows instead of an error.
- **Colors:** warnings are berry with their label, not orange (owner ruling 2026-12-22/23). Red stays on critical issues, which are errors. Primary buttons are logo green.
- **Not changed:** `gtin_core.py`, the cost section's figures, and the PDF's heading font (`brand_fonts/` is vendored from the shared palette package).

