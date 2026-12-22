# Creek CLI Facts & Guardrails

Verified against `solcreek/creek` `origin/main` commit `8fc7d389` (`@solcreek/cli@0.4.59`).

## Invocation defaults

- Prefer `npx -y creek@latest <command>` when `creek` is not confirmed to be installed globally.
- Always pass `--json` for structured output (non-TTY environments also auto-enable `--yes` and `--json`).
- Inspect `ok` (`true` / `false`) and follow `breadcrumbs` in JSON responses.
- Every project command accepts `--project <slug>` and resolves project identity in order: `--project`, `creek.toml` `[project].name`, wrangler config `name`, framework `package.json` `name` (never the directory name).

## Authentication & explicit deploy flags

- Detect auth state with `npx -y creek@latest whoami --json`.
- `creek login` needs an interactive terminal. From an agent it exits with `interactive_login_unsupported` (`packages/cli/src/commands/login.ts`), so the user runs it: see [`user-steps.md`](user-steps.md).
- Non-TTY agents must **never** run bare `creek deploy` (`packages/cli/src/commands/deploy.ts:278`).
- Standard deploy sequence:
  1. Use [preflight](../scripts/preflight.mjs) with the intended target and project. It runs `whoami` followed by `deploy --sandbox --dry-run --json` or `deploy --prod --dry-run --json`. Require `wouldDeploy: true` even when the command exits 0 and reports `ok: true` (`packages/cli/src/commands/deploy.ts:622-677`).
  2. Sandbox preview, including signed-in users: `npx -y creek@latest deploy --sandbox --yes --json`
  3. Requested production release (requires login): `npx -y creek@latest deploy --prod --yes --json`
- **First-deploy ToS prompt in PTY environments:** On a fresh machine (`~/.creek/tos-accepted` absent), `creek deploy` prints the Terms of Service / Acceptable Use URLs and asks `Accept? [y/N]` when stdin/stdout is a TTY, even with `--json` (`packages/cli/src/utils/tos.ts`). Passing `--yes` (after making the user aware of the Creek terms when it is their first deploy) avoids hanging inside PTY-backed agent runners.
- Both `--sandbox` and `--prod` attach a `proof` object (an automatic `GET` of the live URL with HTTP status and `ttfbMs`) and exit `1` if `proof.ok` is false (`deploy.ts:329-410, 2151-2184, 2401-2441`).
- Sandbox deploys also emit `sameOriginApi`, `sameOriginApiHint`, `ephemeralData: true`, and `ephemeralDataWarning` in JSON output.
- Production URL JSON also includes `defaultUrl`, `primaryDomain`, and `customDomains` when configured (`@solcreek/cli@0.4.58`).
- **`--prod` ignores the git branch:** `creek deploy --prod` publishes the current folder to production from any branch (`packages/cli/src/commands/deploy.ts:2821`, `packages/control-plane/src/modules/tenant/scope-guard.ts:157-158`). Branch previews come from the GitHub connection.
- **Production deploy timeout:** The CLI waits 2 minutes by default; `--wait <duration>` accepts up to `60m`. When it runs out it exits `1` with `error: "timeout"` and a `deploymentId` while the server keeps deploying. Continue with `creek deployments wait <id> [--timeout 10m] --json`: exit `0` when live, `1` with `deployment_failed`, `deployment_cancelled`, or `timeout` (`retryable: true`) (`packages/cli/src/commands/deployments.ts`).
- Monorepo subprojects can deploy from repo root via `creek deploy --path <subdir>`.

## Unregistered sandbox hard limits

Source files: `packages/sandbox-api/src/routes.ts:36-51, 78, 278-292`, `packages/sandbox-api/src/provision.ts:33-36, 76-127`, `packages/sandbox-dispatch/src/index.ts:22-27`, `packages/sandbox-outbound/src/index.ts:8-9, 98-112`.

- **No CLI deletion:** Every `creek deploy --sandbox` creates a new sandbox. The CLI has no command to delete an existing sandbox.
- **Early deletion through the API:** `curl -X DELETE https://sandbox-api.creek.dev/api/sandbox/<sandboxId>` ends a sandbox and frees its active slot, without login. In Windows PowerShell write `curl.exe`, because `curl` there is a different command. Afterwards the URL returns `410` and `creek status <sandboxId>` says `expired` (tested live 2026-12-22). It works only from the IP that created it (`403 forbidden` otherwise) and does not reset the hourly deploy cap (`packages/sandbox-api/src/routes.ts:492-521`, `apps/www/content/docs/api.mdx`). It cannot be undone, and on shared Wi-Fi other people's sandboxes have the same IP: delete only a `sandboxId` this user created, after they agree.
- **After expiry:** The URL returns HTTP `410` with a "Sandbox Expired" page (`packages/sandbox-dispatch/src/index.ts:338-347`). This is normal, not an app fault.
- **Static folders publish everything:** With no build step, the build output is `.`, and every file is uploaded except a fixed list (`.env`, `.env.local`, `.env.production`, `.git`, `node_modules`, config files). `.claude/`, notes, and scripts become public unless `.assetsignore` lists them (`packages/cli/src/utils/bundle.ts:10-47`).
- **Per-IP active cap:** At most **3 active sandboxes per IP** (`MAX_ACTIVE_SANDBOXES_PER_IP = 3`), each with a **60-minute TTL** (`SANDBOX_TTL_MINUTES = 60`).
- **Hourly deploy cap:** `5/hr` for CLI / unverified requests, `15/hr` for verified agents (`RATE_LIMITS`).
- **Per-sandbox runtime caps:** `1,000` total requests (`REQUEST_CAP`), `50` unique visitor IPs (`VISITOR_CAP`), `500ms` CPU time, `20` subrequests per request (`SANDBOX_LIMITS`).
- **Ephemeral resource caps:** At most **1 D1**, **1 R2**, and **1 KV** (maximum **3 provisioned resources** total). Migrations collected by the CLI auto-apply to the ephemeral D1.
- **Unsupported in anonymous sandboxes:** User secrets/env vars, `worker_loader` (Dynamic Workers), Cron triggers, Queues, Workers AI, and Durable Objects.
- **Outbound network egress is blocked:** Any Worker-side `fetch()` to an external host returns HTTP `403` with `error: "sandbox_egress_blocked"`. After **5 blocked outbound calls** (`OUTBOUND_BLOCK_THRESHOLD = 5`), the sandbox is marked `blocked` **and the originating IP is blocked for 24 hours** (`IP_BLOCK_TTL_SECONDS = 86_400`). Apps that call external APIs from the server **must** use `creek login` and deploy to production — never deploy them to an anonymous sandbox.

## Preview deploys and automation

- **Previews share production data:** A branch or pull request deploy runs with the project's production database, storage, and cache, and with every variable set for `all` or `preview`. Release migrations are skipped (`packages/control-plane/src/modules/deployments/deploy-job.ts:296-306`, `apps/www/content/docs/cli.mdx`). Only `--sandbox` is isolated.
- **GitHub connection:** With the Creek Deploy GitHub App connected, a push to the production branch deploys production. Other branches and pull requests get a preview when both auto-deploy and previews are on (`packages/control-plane/src/modules/github/handlers.ts:218-241`). `creek deploy --from-github --prod --project <slug> --json` deploys the latest production-branch commit remotely.
- **`CREEK_TOKEN`:** When this variable is set, even to an empty string, it replaces the saved login (`packages/cli/src/utils/config.ts`).
- **API keys:** Created in the dashboard; `creek keys create` exits with `session_required`. The dashboard form asks only for a name (`apps/dashboard/src/routes/_authenticated/api-keys.tsx`), and a key without scopes is `kind: "legacy"`: full access in every team. `creek keys self --json` shows the kind, scopes, and expiry of the key in use.

## `creek claim` caveat

Source: `packages/cli/src/commands/claim.ts:44-63, 206-228`.

- Requires `creek login`.
- Accepts `<sandboxId>` and optional `--name <slug>` **only** — there is no `--prod` flag.
- Reserves an **empty project only** (`deployed: false`, `productionDeploymentId: null`).
- Does **not** promote the sandbox deployment and does **not** transfer ephemeral sandbox D1 data.
- Afterward, run `creek deploy --prod` from a project whose `creek.toml`, `wrangler.*`, or `package.json` `name` matches the claimed project slug.

## Edge caching rules

- **Production (`dispatch-worker`):** Passes the Worker's `Cache-Control` header through verbatim (`packages/dispatch-worker/src/cache-passthrough.test.ts:183-254`).
- **Sandbox (`sandbox-dispatch`):** Overrides `GET` and `HEAD` responses that lack `Set-Cookie` and lack `private`, `no-store`, or `no-cache` (`packages/sandbox-dispatch/src/index.ts:109-124, 471-485`):
  - Fingerprinted build assets (`/_astro/`, `/_next/static/`, `/_app/immutable/`, `/_nuxt/`, `/_svelte-kit/`): `public, max-age=31536000, immutable`.
  - `text/html`: `public, max-age=60, s-maxage=60`.
  - Everything else (including dynamic JSON API `GET` routes!): **`public, max-age=3600, s-maxage=3600` (1 hour)**.
- **Rule:** Always set `Cache-Control: no-store` on dynamic `GET` routes (API reads, live counts, user-specific responses).

## Key commands and caveats

- **`creek verify <url> [--contains <needle>] [--timeout-ms <ms>] --json`** (`packages/cli/src/commands/verify.ts`): `--contains` accepts only **one** substring per call (not repeatable). Because sandboxes inject a banner script, assert app-specific markup rather than matching the whole HTML document.
- **`creek doctor [--last | --auth [--prod]] [--project <slug>] --json`** (`packages/cli/src/commands/doctor.ts`):
  - Pre-deploy static check can report green falsely when runtime, worker, or auth errors exist. Never rely on it alone.
  - `--last` fetches the most recent failed deployment's build log and matches `CK-*` codes (requires login).
  - `--auth [--prod]` verifies token format, session, key scopes, and project access without deploying.
- **`creek dev` 502** (`packages/cli/src/dev/dev-proxy.ts:178-181`): Local dev proxy returns `502 Worker unavailable` when the local worker crashes or fails to boot. Verify build and logic first; if `creek dev` API calls return 502, test against a deployed sandbox URL (or prod).
- **Database migrations:** There is **no** top-level `creek migrate` command. Use `creek db migrate [name] [--project <slug>] [--dir <path>] [--dry-run] [--resume] --json` (`packages/cli/src/commands/db.ts:335-380`).
  - **Sandbox vs production difference (verified live on `0.4.59`):** Anonymous `deploy --sandbox` auto-applies `migrations/*.sql` to its ephemeral D1. Production `deploy --prod` with `[resources] database = true` auto-provisions and attaches a team D1 named `creek-<uuid-hex>` (not the project slug), **but does not auto-apply `migrations/*.sql`** — run `creek db migrate --project <slug> --json` explicitly on production.
  - **Apply on deploy (opt-in):** `[release] migrations = true` in `creek.toml` (default `false`) applies pending migrations on each production deploy, after resources are provisioned and before the new version goes live. A failed migration fails the deploy. Branch deploys never migrate. It needs a database bound as `DATABASE` or `DB` (`apps/www/content/docs/cli.mdx`).
- **Team-owned resources (`db` / `storage` / `cache`):** Create with `creek <db|storage|cache> create <name> --json`, bind with `creek <db|storage|cache> attach <name> --to <project> --as <BINDING> --json`, and detach with `creek <db|storage|cache> detach <name> --from <project> --as <BINDING> --yes --json` (`packages/cli/src/commands/resource-cmd.ts`). Create/attach are idempotent (`alreadyExists: true`). Default `attach` binding names: `DB`, `STORAGE`, `KV`. `[resources]` in `creek.toml` binds `DATABASE`, `STORAGE`, `CACHE`, and `AI`, with `DB` and `KV` kept as older aliases of the same resources (`packages/sdk/src/bindings/index.ts`).
- **`creek deployments list` quirk (`0.4.59`):** Calling `creek deployments --project <slug> --json` can parse `<slug>` as an unknown subcommand (`unknown_command`). Always include the `list` subcommand: `creek deployments list --project <slug> --json`.
- **Next.js adapter detection:** Next.js `>= 16.2.3` uses `@solcreek/adapter-creek` automatically; versions below `16.2.3` fall back to the OpenNext path (`packages/cli/CHANGELOG.md`).
- **`creek metrics [--project <slug>] [--period 1h|6h|24h|7d|30d] --json`** (`packages/cli/src/commands/metrics.ts:18-20`): Returns total requests (including edge cache hits), worker invocations, error count, and method/scriptType/statusBucket breakdowns. **Does not expose p50/p99 latency** — measure latency directly against the live URL (`creek verify --json` `ttfbMs` and repeated `curl -w` timings).
- **`creek logs [--project <slug>] [--since 1h] [--errors] [--deployment <id>] [--follow] --json`** (`packages/cli/src/commands/logs.ts`): Emits NDJSON with `--json`. Only Worker invocations appear; edge-cached responses bypass the Worker and will not show up.
- **`creek rollback [deployment-id] [--project <slug>] [--message "<reason>"] [--dry-run] --json`** (`packages/cli/src/commands/rollback.ts`): Requires a previous active production deployment (at least 2 prod deploys). Never pass `--to` for Creek Cloud (`--to` is only for self-host `--host`).
- **`creek env set <KEY> <VAL> [--target production|preview|all] [--project <slug>] --json`** (`packages/cli/src/commands/env.ts:53-57`): Returns `applied: false, pendingDeploy: true`; new values apply on the **next deploy**. `creek env ls --json` is write-only (`valuesWriteOnly: true` — secret values are not returned).
- **`creek projects delete <slug> --json`** (`packages/cli/src/commands/projects.ts:45-53`): Deletes the project only. Team-owned D1/R2/KV resources are **not** deleted.
- **No billing/usage CLI:** `packages/cli/src/command-tree.ts` has no billing or quota-usage command.

## Architecture guardrails (Creek vs raw Cloudflare)

- **Config order:** `creek.toml`, then `wrangler.jsonc` / `wrangler.json` / `wrangler.toml`, then `package.json`, then `index.html`; the first match wins (`packages/sdk/src/config/resolved-config.ts:70-110`). A wrangler-only project can deploy as it is (dry run checked on `0.4.59`).
- Adding `creek.toml` **replaces** the wrangler bindings; it does not merge them. Only `compatibility_date` and `compatibility_flags` still come from the wrangler config.
- Do **not** add bindings to a wrangler config by hand to get Creek resources — use `[resources]` or `creek db create` and `attach`.
- Do **not** run `wrangler d1 create` — team-owned databases are created with `creek db create <name>` and attached with `creek db attach`.
- Do **not** maintain separate sandbox vs production code paths — gate optional secrets on `env.MY_KEY` being present.
- Do **not** duplicate DB schemas or queries across `db.local.ts` and `db.prod.ts` — keep one shared schema and one shared routes module, splitting only thin boot files (`server/local.ts` for Node/better-sqlite3, `server/worker.ts` for Worker/D1).
