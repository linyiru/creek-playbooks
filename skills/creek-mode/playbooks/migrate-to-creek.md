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
   - **The project already has a wrangler config:** Creek reads it directly, so `creek.toml` is not required. Run the [preflight](../scripts/preflight.mjs) first and check that `config.source`, the entry point, and `bindings` are right. If they are, keep the file and deploy.
     - When the plan shows an empty `buildCommand` (no framework detected), Creek runs no build. If the entry point or static files are generated, run the project's build first and check that the output exists.
     - Vectorize and Hyperdrive bindings are skipped. Durable Objects are not confirmed to work: a dry run that lists one does not prove it. Compare every binding in the wrangler config with the plan, and settle any gap before deploying.
     - Its `database_id` points to a database in the user's own Cloudflare account. Creek uses databases owned by the Creek team, so do not assume that existing data comes along. Plan an export and import, and check row counts, before switching traffic.
     - Add `creek.toml` only when the user wants Creek features that need it, such as `[release] migrations`. It **replaces** the wrangler bindings instead of merging with them, so compare `bindings` in a dry run before and after.
   - **No config file:** let Creek detect the framework, or create `creek.toml` when resources or a custom build are needed.
   - **Next.js:** Versions `>= 16.2.3` auto-detect and build with `@solcreek/adapter-creek`; versions below `16.2.3` fall back to the OpenNext path.
   - **SQLite / local databases:** Keep one shared schema and one shared routes module, splitting only the thin boot files (`local.ts` for Node/better-sqlite3, `worker.ts` for Worker/D1) instead of duplicating queries.
   - Add `Cache-Control: no-store` to dynamic `GET` routes so sandbox caching (1 hour default) never serves stale responses.
4. **Move environment variables safely (Requires `creek login` for prod).** Configure needed keys via `npx -y creek@latest env set <KEY> <VALUE> --target production|preview|all --json`. Use `production` for anything a branch preview must not see: the default, `all`, includes previews. Remind the user that env changes take effect on the next deploy.
5. **Run pre-deploy diagnostics and local build.** Run:
   ```bash
   npx -y creek@latest doctor --json
   ```
   Fix any reported Workers-incompatible Node APIs or dual-driver splits, then run the project's build command locally. (Note: `creek doctor` green is static only and does not replace live verification.)
6. **Deploy via [`ship.md`](ship.md) and confirm via [`verify.md`](verify.md).**

**Evidence delivered:** Migration audit summary (framework, version path, monorepo subpath, config file used, resources and bindings, env key names, and config/code adjustments), `creek doctor --json` and local build output, and the deployed Creek URL with `proof` and `verify` results.
