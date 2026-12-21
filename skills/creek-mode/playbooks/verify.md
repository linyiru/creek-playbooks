# Verify

**Scope:** Prove on the live deployed URL that the app works end to end, fits a mobile screen, leaks no secrets, and is covered by a re-runnable check script.

## Steps

1. **Check the live page and expected content.** Run:
   ```bash
   npx -y creek@latest verify "<URL>" --contains "<distinct app text>" --json
   ```
   - `--contains` accepts **one** substring per invocation; run it again for additional markers.
   - Do not match the entire HTML document on a sandbox URL — sandboxes inject a banner script.
   - Works without login.
2. **Check permission before testing writes.** Treat production and unknown data as read-only unless authorized for scoped test writes. Review existing scripts for side effects before running them. If writes are out of scope, use a read-only smoke test and identify persistence as unverified.
   - **When authorized, exercise a real write-then-read.** For forms, voting walls, CRUD tools, or uploads, submit a realistic test record against the live endpoint (or UI), then fetch it back immediately and reload to confirm persistence and catch stale caching (sandbox caches GET responses without `no-store` / `private` / `no-cache` for 1 hour). Use a unique synthetic marker and remove only your own test rows when deletion is authorized.
   - If a Worker calls an external API on an unregistered sandbox, stop without retrying (5 blocked outbound calls ban the IP for 24 hours).
3. **Save a re-runnable check script.** Turn the user's "what counts as done" criteria into a small standalone script in the repo (for example `scripts/check-live.mjs`, accepting the target URL as an argument). It should assert:
   - Expected HTTP status codes and key response substrings
   - Dynamic `GET` routes return fresh data (and include `Cache-Control: no-store` where appropriate)
   - Critical API write-then-read path (or safe smoke test when prod data must not be polluted)
   Run the script once against the live URL and confirm exit code `0`.
4. **Check mobile width.** Open or inspect the live URL at a ~375px wide viewport. Confirm there is no horizontal overflow, clipped text, overlapping sticky header, or unreachable submit button.
5. **Run a pre-share safety & exposure check.** Before the user shares the link widely:
   - **Secret & token scan:** Inspect built frontend assets, HTML response, public API payloads, and `creek.toml` to confirm no API keys, passwords, or private tokens are exposed.
   - **Unprotected admin / PII endpoint check:** Probe listing, export, or admin routes (for example `/api/signups`, `/admin`, `/api/export`) without credentials to confirm private user fields (emails, phone numbers, internal notes) are not publicly returned when they should require authentication or be omitted from public responses.
   - **Query safety & basic input bounds:** Confirm D1 SQL queries use parameterized `.bind()` calls (no string interpolation of user input) and write endpoints enforce basic required-field and payload-length checks.

**Evidence delivered:** `creek verify --json` output, live write-then-read request/response results, path and exit status of the re-runnable check script, mobile viewport check summary, and pre-share safety results (secret scan, unprotected admin/PII endpoint probe, and query/input bounds check).
