# Change

**Scope:** Modify an existing Creek app while pinning current live behavior beforehand, preserving production data across schema changes, and re-verifying after deploy.

## Steps

1. **Pin current live behavior before editing.** Review the existing check script for writes and use the [verification safety rules](verify.md) before running it (for example `node scripts/check-live.mjs "<URL>"`) against the currently deployed URL. If no check script exists yet, run [`verify.md`](verify.md) first to create the baseline check. Confirm it passes before changing code.
2. **Check scope and auth impact.** Check whether the requested change adds new bindings (D1, R2, KV), changes database schema, adds secrets/env vars, or introduces Worker-side outbound API calls.
   - If the user is unregistered and the change pushes past sandbox limits (max 1 D1 / 1 R2 / 1 KV, no secrets, no outbound Worker fetches), explain the limit and either adjust the design or ask them to run `creek login`.
3. **Handle database schema changes safely.**
   - **Production (Requires `creek login`):** Write forward-compatible SQL migrations so existing rows remain intact (avoid destructive drops unless requested and backed up). Preview first with:
     ```bash
     npx -y creek@latest db migrate --dry-run --json
     ```
     Then apply:
     ```bash
     npx -y creek@latest db migrate --json
     ```
     (There is no top-level `creek migrate` command; pass `--name`, `--project <slug>`, or `--dir <path>` as needed, and `--resume` only to reconcile an interrupted migration.)
   - **Unregistered sandbox:** Explain upfront that every `creek deploy --sandbox` provisions a brand-new ephemeral D1 and auto-applies migrations, so existing sandbox data is **not** preserved across redeploys.
4. **Make the smallest edit and build locally.** Keep shared schema/routes clean, keep `Cache-Control: no-store` on dynamic `GET` routes, and confirm the local build passes before deploying.
5. **Deploy via [`ship.md`](ship.md) and rerun checks.** Run the baseline check script against the new live URL to prove old behavior stayed intact, then add and run checks for the new behavior. Never delete or weaken a pinned check to make the update pass.

**Evidence delivered:** Before-and-after check script output on the live URL, new assertions covering the change, `creek db migrate` dry-run/apply output if production schema changed, and the updated live URL with `proof`.
