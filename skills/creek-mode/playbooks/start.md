# Start

**Scope:** Turn a short description into the smallest working first version on Creek, or answer a read-only "can Creek do this?" question honestly.

## Steps

1. **Restate the goal in one line.** State what is being built, who uses it, and what visible result counts as working.
2. **Handle read-only feasibility questions directly.** If the user is only asking whether Creek can run an idea, do not create files. List the capabilities needed (static assets, D1, R2, KV, secrets/env vars, Worker outbound calls to external APIs, cron, queue, Workers AI) and check them against [`../references/creek-facts.md`](../references/creek-facts.md):
   - Unregistered sandbox supports: static sites, Workers, up to **1 D1 + 1 R2 + 1 KV** (max 3 total), automatic D1 migrations.
   - Requires `creek login` + production deploy: secrets/env vars, **any Worker-side outbound `fetch()` to external APIs** (blocked in anonymous sandboxes with 403; 5 hits ban the IP for 24h), Cron, Queue, Workers AI, Durable Objects, custom domains, persistent data.
   - Give a clear verdict (works unregistered, works after `creek login`, or needs a narrower scope) and stop.
3. **Ask at most one clarifying question, then build.** Ask only if one missing choice would force a rewrite (for example: whether submissions need to persist across devices). Otherwise pick sensible defaults and proceed immediately without waiting for confirmation.
4. **Check auth state and align scope.** Run `npx -y creek@latest whoami --json`.
   - If **unregistered** and the idea requires a blocked capability (especially secrets or Worker outbound API calls), adapt the smallest first version to stay sandbox-safe (or tell the user upfront that `creek login` is required before deploying).
   - If the app will hold real user data in a sandbox, warn right away: sandboxes expire after 60 minutes, and `creek claim <sandboxId> [--name <slug>]` reserves an empty project without transferring sandbox data.
5. **Build with Creek-native structure in the app's own folder.** Check the [folder rules](../references/project-notes.md) first: never build inside the `creek-playbooks` repository, the home folder, or Desktop. Keep the slice minimal:
   - Declare resources in `creek.toml` instead of adding bindings to `wrangler.toml` by hand.
   - When using a database, keep one shared schema and one shared routes module with thin boot files (`local.ts` / `worker.ts`) — do not split into duplicated local/prod schemas.
   - Add `Cache-Control: no-store` to every dynamic `GET` API response so sandbox edge caching (1 hour default) never serves stale data.
   - Never hard-code secrets or API keys in source files.
6. **Confirm locally first, then make a save point** ([how](../references/project-notes.md)). Run the project's build command (and basic local checks) before spending a sandbox slot or deploying to production. Remember: unregistered IPs may hold at most 3 active sandboxes.
7. **Hand off to [`ship.md`](ship.md), then [`verify.md`](verify.md).** Do not stop at a local build unless the user limited the task to planning, feasibility or local work. After the deploy, write `CREEK-NOTES.md` so the app can be found again in a later session.

**Evidence delivered:** One-line goal summary, capability/auth assessment (including any sandbox adjustments and the `claim` data warning if applicable), local build result, and the live URL with `proof` and verification output from `ship` / `verify` (or, for read-only questions, the capability verdict table).
