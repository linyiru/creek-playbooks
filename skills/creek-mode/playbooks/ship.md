# Ship

**Scope:** Deploy verified code to Creek using explicit target flags and confirm the live URL responds properly.

## Deploy-only requests

When the user only wants an existing app deployed ("just deploy", "do not touch my code"), or clearly runs their own workflow:

- Do steps 1–5. Use the project's own build and tests for step 1.
- Do not edit code or config, and do not create `CREEK-NOTES.md`, check scripts, or commits. If preflight requires a change (for example `.assetsignore`), say what and why, and ask first.
- Verify with `proof` and one `creek verify` call. Do not write test data.
- Report only the live URL, the deployment ID (or `sandboxId` and its end time), and the check result. Add a warning only if something needs their attention.

Everyone else gets the full steps.

## Steps

1. **Pass local checks first.** Confirm the build succeeds locally and run any local check script or test suite before deploying. Unregistered users have a hard cap of 3 active sandboxes per IP for 60 minutes (and the CLI cannot delete old sandboxes), so never spend a deploy on an unbuilt or obviously broken project.
2. **Select the intended target.** Use `sandbox` for a temporary preview even if signed in. Use `prod` for a requested production release **(Requires `creek login`)**. Never substitute a different target after an error. If the request is ambiguous, resolve the target before publishing.
   - Stop before any sandbox deploy that needs secrets, Cron, Queues, Workers AI, custom domains, persistent data or external Worker fetches. Offer a narrower preview or an authenticated release. Five blocked fetches can ban the IP for 24 hours.
3. **Run the read-only [preflight](../scripts/preflight.mjs)** from the app root. Resolve the script path relative to this skill. Supply the intended project name from the app config and, for a monorepo, the same subdirectory you will deploy.
   ```bash
   node "<skill-dir>/scripts/preflight.mjs" sandbox "<expected-project>"
   ```
   For production replace `sandbox` with `prod`. Append the subdirectory as a positional argument when needed. The script runs `npx -y creek@latest whoami --json` and a target-specific `deploy --dry-run --json`. Stop on a nonzero exit. If it lists private files that would be published, add them to `.assetsignore` ([list](../references/project-notes.md)) and rerun it. Inspect framework, render mode, bindings and findings before continuing.

   | Last result | Next action |
   |---|---|
   | `whoami` authenticated or `not_authenticated` for sandbox | Preview that exact target |
   | Expired, unusable or unrecognized credentials | Stop and report the auth issue |
   | Plan lacks `ok: true` or `wouldDeploy: true`, has errors, or disagrees on auth, target, project or directory | Stop, fix the cause and repeat preflight |
   | Plan passes and the user requested a preview of the plan only | Report the plan and stop |
   | Approved plan matches the request and local checks | Use the returned flags once |

   If no project name is available for a static asset directory, review the explicit sandbox dry-run manually. Verify the directory, target, authentication, `wouldDeploy`, and findings. Do not use this exception for production or to override a failed check.
4. **Deploy with an explicit flag.** Never run bare `creek deploy` from an agent. Pass `--yes` so PTY-backed runners do not hang on the first-deploy Terms of Service `Accept? [y/N]` prompt (and mention Creek's ToS/AUP URLs on a user's first deploy):
   - Sandbox preview:
     ```bash
     npx -y creek@latest deploy --sandbox --yes --json
     ```
   - Production **(Requires `creek login`)**:
     ```bash
     npx -y creek@latest deploy --prod --yes --json
     ```
   - Use the same working directory and `--path <subdir>` as the plan. Repeat preflight if the inputs changed.
5. **Inspect the result and `proof`.**
   - Check `ok === true` and `proof.ok === true` in the JSON output (both `--sandbox` and `--prod` automatically `GET` the live URL and exit `1` if `proof` fails).
   - **A production `error: "timeout"` is not a failure.** The CLI stopped waiting (2 minutes by default), and the server is still deploying. Do not deploy again. Wait on the `deploymentId` from the output:
     ```bash
     npx -y creek@latest deployments wait <deploymentId> --timeout 10m --json
     ```
     Exit `0` means it is live: check the URL with `creek verify`, because a timed-out deploy has no `proof`. `deployment_failed` and `deployment_cancelled` are real failures. Another `timeout` means wait again. For a slow project, pass `--wait 15m` to the deploy (maximum 60m). If the output has no `deploymentId`, find it with `deployments list --project <slug> --json`. For a sandbox timeout, check `creek status <sandboxId> --json` when you have an ID. If it times out again, the upload is usually too large: reduce the number or size of static files instead of retrying.
   - If deployment fails (including `429 active_sandbox_limit`, `429 rate_limited`, `403 sandbox_egress_blocked`, `403 ip_blocked`, or build/runtime failure), hand off immediately to [`bug-fix.md`](bug-fix.md) with the exact JSON output.
   - Verify each user-required content marker on the returned URL with `creek verify "<URL>" --contains "<marker>" --json`. A failed assertion blocks success even on HTTP 200. Do not redeploy to retry verification.
6. **Note sandbox caveats for all previews.** State the `sandboxId`, the 60-minute expiration window, and this warning whenever the app stores data: `creek claim <sandboxId> [--name <slug>]` reserves an **empty project only** — it does not promote the sandbox deploy or carry sandbox D1 data over.
7. **Record the result** (not for deploy-only requests). Update `CREEK-NOTES.md` with the link, its end time, and the `sandboxId` or project slug ([format](../references/project-notes.md)).

**Evidence delivered:** Target mode (`sandbox` 60-min preview or `prod`), live URL (plus `defaultUrl` / `primaryDomain` when present on prod), `sandboxId` or `deploymentId`, and the `proof` summary (HTTP status and `ttfbMs`).
