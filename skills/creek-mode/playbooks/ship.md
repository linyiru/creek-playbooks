# Ship

**Scope:** Deploy verified code to Creek using explicit target flags and confirm the live URL responds properly.

## Steps

1. **Pass local checks first.** Confirm the build succeeds locally and run any local check script or test suite before deploying. Unregistered users have a hard cap of 3 active sandboxes per IP for 60 minutes (and the CLI cannot delete old sandboxes), so never spend a deploy on an unbuilt or obviously broken project.
2. **Check login state.** Run:
   ```bash
   npx -y creek@latest whoami --json
   ```
   - Logged in → target is `prod` (`--prod`).
   - Not logged in → target is `sandbox` (`--sandbox`).
   - If the app requires secrets, Cron, Queue, Workers AI, custom domains, persistent data, or Worker-side outbound `fetch()` calls to external APIs and the user is **not** logged in, **stop before deploying to sandbox** (outbound Worker fetches trigger `403 sandbox_egress_blocked`, and 5 hits ban the IP for 24 hours). Ask the user to run `creek login` or narrow the app first.
3. **Preview the deploy plan.** Run:
   ```bash
   npx -y creek@latest deploy --dry-run --json
   ```
   Verify the detected framework, render mode, project name, and declared bindings (`d1` / `r2` / `kv`). Note that `creek doctor --json` can catch static misconfigurations, but it can report green falsely — never treat it as a substitute for live verification.
4. **Deploy with an explicit flag.** Never run bare `creek deploy` from an agent. Pass `--yes` so PTY-backed runners do not hang on the first-deploy Terms of Service `Accept? [y/N]` prompt (and mention Creek's ToS/AUP URLs on a user's first deploy):
   - Unregistered:
     ```bash
     npx -y creek@latest deploy --sandbox --yes --json
     ```
   - Registered **(Requires `creek login`)**:
     ```bash
     npx -y creek@latest deploy --prod --yes --json
     ```
   - For a monorepo subproject, add `--path <subdir>`.
5. **Inspect the result and `proof`.**
   - Check `ok === true` and `proof.ok === true` in the JSON output (both `--sandbox` and `--prod` automatically `GET` the live URL and exit `1` if `proof` fails).
   - If deployment fails (including `429 active_sandbox_limit`, `429 rate_limited`, `403 sandbox_egress_blocked`, `403 ip_blocked`, or build/runtime failure), hand off immediately to [`bug-fix.md`](bug-fix.md) with the exact JSON output.
6. **Note sandbox caveats when unregistered.** State the `sandboxId`, the 60-minute expiration window, and this warning whenever the app stores data: `creek claim <sandboxId> [--name <slug>]` reserves an **empty project only** — it does not promote the sandbox deploy or carry sandbox D1 data over.

**Evidence delivered:** Target mode (`sandbox` 60-min preview or `prod`), live URL (plus `defaultUrl` / `primaryDomain` when present on prod), `sandboxId` or `deploymentId`, and the `proof` summary (HTTP status and `ttfbMs`).
