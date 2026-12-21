# Migrate to Creek

**Scope:** Bring an existing local or external project (Next.js, Astro, Vite, Hono, Vercel, Netlify, Wrangler, or monorepo) onto Creek with minimal disruption and live verification.

## Steps

1. **Audit the existing repository before editing.** Identify:
   - Framework and version, build command, and output directory.
   - Whether the app lives in a monorepo subdirectory (deployable from repo root via `creek deploy --path <subdir>`).
   - Required environment variables (from `.env.example`, config references, or `.env` keys — do **not** paste secret values into chat or git).
   - Any server-side outbound `fetch()` calls to external APIs, Cron/Queue jobs, or existing database/storage adapters.
2. **Check auth state and capability fit.** Run `npx -y creek@latest whoami --json`.
   - If the app needs secrets, server-side outbound calls to external APIs, Cron, Queue, Workers AI, or persistent databases, state upfront that `creek login` and `--prod` are required (anonymous sandboxes block outbound Worker fetches with `403 sandbox_egress_blocked`, and 5 blocked calls ban the IP for 24 hours).
3. **Map framework and config to Creek.**
   - Create or update `creek.toml` as the single config source (do **not** hand-edit `wrangler.toml` for bindings; map legacy `wrangler.toml` bindings into Creek resources instead).
   - **Next.js:** Versions `>= 16.2.3` auto-detect and build with `@solcreek/adapter-creek`; versions below `16.2.3` fall back to the OpenNext path.
   - **SQLite / local databases:** Keep one shared schema and one shared routes module, splitting only the thin boot files (`local.ts` for Node/better-sqlite3, `worker.ts` for Worker/D1) instead of duplicating queries.
   - Add `Cache-Control: no-store` to dynamic `GET` routes so sandbox caching (1 hour default) never serves stale responses.
4. **Move environment variables safely (Requires `creek login` for prod).** Configure needed keys via `npx -y creek@latest env set <KEY> <VALUE> --target production|preview|all --json`. Remind the user that env changes take effect on the next deploy.
5. **Run pre-deploy diagnostics and local build.** Run:
   ```bash
   npx -y creek@latest doctor --json
   ```
   Fix any reported Workers-incompatible Node APIs or dual-driver splits, then run the project's build command locally. (Note: `creek doctor` green is static only and does not replace live verification.)
6. **Deploy via [`ship.md`](ship.md) and confirm via [`verify.md`](verify.md).**

**Evidence delivered:** Migration audit summary (framework, version path, monorepo subpath, resources, env key names, and config/code adjustments), `creek doctor --json` and local build output, and the deployed Creek URL with `proof` and `verify` results.
