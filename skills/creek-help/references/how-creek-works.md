# How Creek Works

For people who already build software and want to know what Creek does with their project. Checked against Creek CLI `0.4.59`.

## What happens to a request

```text
visitor → Creek's router (looks up the hostname) → your project's live version
                                                     ├─ static files
                                                     └─ your Worker → database, storage, cache
```

- Your code runs on Cloudflare Workers in Creek's account. You need no Cloudflare account.
- If a static file matches the path, it is served directly and your Worker does not run. `[build] run_worker_first` changes this.
- Every deploy is uploaded as its own version. Production points to one of them, so `creek rollback` moves that pointer back instead of rebuilding.
- Databases, storage, and caches belong to your **team**, not to a deployment. Rolling back code does not roll back data, and deleting a project does not delete its database.

## Three places your code can run

| | Sandbox | Preview (branch or pull request) | Production |
|---|---|---|---|
| How to create it | `creek deploy --sandbox` | Push a non-production branch with the [GitHub connection](../../creek-mode/playbooks/automate.md) | `creek deploy --prod`, or push the production branch |
| Account | Not needed | Needed | Needed |
| Lifetime | 60 minutes | No 60-minute limit | No 60-minute limit |
| Database, storage, cache | New and temporary | **The same ones production uses** | The project's own |
| Environment variables | None | Those set for `all` or `preview` | Those set for `all` or `production` |
| Calls to external APIs from the server | Blocked | Allowed | Allowed |
| Migrations | Applied automatically | Never applied | Only when you ask (see below) |
| Cron and queues | No | No | Yes |

A preview is not isolated from production data. To run code you do not trust, use a sandbox.

`creek deploy --prod` ignores which git branch you are on: it publishes the files in the current folder.

## Which config file is used

Creek uses the first one it finds: `creek.toml`, then `wrangler.jsonc` / `wrangler.json` / `wrangler.toml`, then the framework in `package.json`, then `index.html`.

| You have | Result |
|---|---|
| No config file | Framework and build are detected |
| Only a wrangler config | Creek reads its name, entry point, D1/KV/R2/AI bindings, vars, and cron. You can deploy without writing `creek.toml`, but if no framework is detected Creek runs no build, so build first when the entry point or static files are generated |
| Both | `creek.toml` decides the name, build, resources, and triggers. `compatibility_date` and `compatibility_flags` still come from the wrangler config |

**Adding `creek.toml` to a wrangler project replaces its bindings; it does not merge them.** For example, a D1 binding named `MYDB` disappears from the plan and `database = true` gives you `DATABASE` instead. Run `creek deploy --prod --dry-run --json` before and after, and compare `bindings`.

With `creek.toml`, `[resources]` gives fixed names: `database` → `env.DATABASE`, `storage` → `env.STORAGE`, `cache` → `env.CACHE`, `ai` → `env.AI`. `env.DB` and `env.KV` are older aliases of the same database and cache.

## When a change takes effect

| Change | Takes effect |
|---|---|
| Code or config | Next deploy |
| Environment variable | Next deploy |
| Migration with `creek db migrate` | Immediately, on the production database |
| Migration with `[release] migrations = true` | During each production deploy, before the new version goes live |
| Rollback | Immediately, for code only |

## Automating it

The CLI prints JSON when it is not run in a terminal, exits `0` on success and `1` on failure, and each error has a stable `error` code. A production deploy that returns `error: "timeout"` is still running on the server: continue with `creek deployments wait <deploymentId> --json` instead of deploying again.

## Full command and config reference

This page explains behavior only. For every command and option, use Creek's own documentation:

- [Creek's official skill](https://github.com/solcreek/creek/tree/main/skills/creek), with references for commands, `creek.toml`, diagnosis, and GitHub setup
- [CLI documentation](https://creek.dev/docs/cli) and [MCP documentation](https://creek.dev/docs/mcp)
- `npx -y creek@latest <command> --help`
