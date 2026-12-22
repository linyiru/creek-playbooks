# Bug Fix

**Scope:** Diagnose deploy failures, broken live behavior, pasted errors, or screenshots by reproducing on the deployed URL, classifying the cause from evidence, fixing minimally, and re-verifying on the same URL.

## Steps

**First rule out a deploy that is still running.** `error: "timeout"` from a production deploy means that the CLI stopped waiting, not that the deploy failed. Do not redeploy or change code: follow the timeout step in [`ship.md`](ship.md).

**Then rule out an expired preview.** A sandbox URL that returns `410` or shows "Sandbox Expired" has reached its 60-minute limit. Nothing is broken: go to [`resume.md`](resume.md).

**If the report is only "it's broken",** open the last known link and look before asking. If you still cannot see a fault, ask one question: what did they click, and what happened instead? A screenshot is enough.

1. **Check for known blocks first.** For an existing 429, `sandbox_egress_blocked` or `ip_blocked`, classify from the supplied evidence in step 3 and stop. Do not repeat the request, deploy or modify code to reproduce a policy error. If no URL was created, use the build or CLI failure as evidence.
   - **When safe, reproduce on the deployed URL.** Hit the live URL or failing endpoint directly and capture the exact HTTP status, headers, response body, and steps to trigger the defect. Do not rely solely on a local reproduction or a verbal report.
   - If the failure happens only during local `creek dev` with `502 Worker unavailable`, remember the dev proxy emits 502 whenever the local worker crashes or fails to boot; verify on a deployed sandbox or production URL instead of looping on `creek dev`.
2. **Gather hard evidence.**
   - Always available (no login): previous deploy error payload, `creek doctor --json` (note: can report green falsely), `creek doctor --auth [--prod] --json`, `creek status <sandboxId> --json`, build output, and any pasted error/screenshot.
   - **When logged in (Requires `creek login`):**
     - Recent failed deploy build log + `CK-*` diagnostics: `npx -y creek@latest doctor --last --json`
     - Specific deploy build log: `npx -y creek@latest deployments logs <id> --json`
     - Runtime errors: `npx -y creek@latest logs --errors --since 1h --json` (edge-cached responses bypass the Worker and never appear in logs)
     - For unregistered users who need logs or build history, explain that `logs`, `deployments logs`, and `doctor --last` require `creek login`, and rely on live HTTP responses, local builds, and `creek status <sandboxId> --json`.
3. **Classify the failure into one bucket.**
   - **Code error:** Runtime exception, bad route/SQL, frontend crash, or stale reads caused by missing `Cache-Control: no-store` on dynamic `GET` routes (sandboxes cache GETs without `private`/`no-store`/`no-cache` for 1 hour).
   - **Config error:** Invalid `creek.toml`, missing binding (adding `creek.toml` to a wrangler project replaces its bindings), missing `env` var (remember `creek env set` applies on the next deploy), or missing key scope (`creek doctor --auth --prod --json`).
   - **Rate limit or policy block:**
     - `429 active_sandbox_limit`: max 3 active sandboxes per IP (60-min TTL, CLI cannot delete old ones) — delete one of the user's own old sandboxes [through the API](../references/creek-facts.md) after they agree, wait for expiry, or sign in.
     - `429 rate_limited`: `5/hr` CLI/unverified (`15/hr` verified agent) — wait for `Retry-After` or run `creek login`.
     - `403 sandbox_egress_blocked`: Worker outbound `fetch()` is disabled in anonymous sandboxes; stop calling external hosts immediately so you do not trigger 5 hits. Explain why an authenticated production release would be required. Do not switch targets automatically.
     - `403 ip_blocked`: IP temporarily blocked (24h TTL after 5 outbound egress violations or policy abuse) — stop requests and wait for expiry.
4. **Test hypotheses and discard unsupported edits.** Write down the top 1–2 hypotheses, gather concrete evidence to eliminate the wrong one, and revert any speculative edit that the evidence fails to support.
5. **Add a failing check before the fix.** Put an assertion reproducing the defect into the check script (or test suite) and confirm it fails against the current broken URL/build.
6. **Apply the minimal fix, deploy via [`ship.md`](ship.md), and re-verify.** Run the exact same reproduction and check script against the deployed URL and confirm the failure is gone.

**Evidence delivered:** Failure classification and root cause, verbatim failing-then-passing reproduction output on the live URL (or exact blocker if rate-limited/egress-blocked), list of any reverted speculative edits, and the fixed live URL with `proof`.
