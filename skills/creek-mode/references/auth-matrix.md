# Creek Cloud access

Use the [official skill](https://github.com/solcreek/creek/tree/main/skills/creek) and `npx -y creek@latest <command> --help --json` for the installed command contract. Apply the following publishing policy even if a client advertises older paths.

| Operation | Account needed? |
|---|---|
| Discovery, local files, build, local tests, `creek dev`, static `doctor` | No |
| `verify` on a public URL | No |
| `whoami --json` | No. Detects the active identity |
| Cloud deploy, production plan, PR deployment setup | Yes. Confirm intent and project separately |
| Project lookup, logs, deployments, metrics, rollback, resources, database, env, domains | Yes. Check effective permissions |
| Anonymous deployment | Never offer or attempt it. Do not switch tools to retry |

## Interpret whoami

- Exit 0 with `ok: true` and `authenticated: true` indicates identity. Check team and scopes separately. An active key can lack deploy access.
- Exit 1 with `ok: false`, `authenticated: false` and `not_authenticated` permits the [sign-in handoff](user-steps.md) when no credentials override the login. A set `CREEK_TOKEN` overrides the saved login even when empty. Have the user correct it in the environment.
- Stop on `session_expired`, `key_unusable`, `api_mismatch`, network problems or malformed output. Report the exact issue without exposing credentials. Never reset another identity or change targets automatically.
- A browser sign-in in a different environment does not establish the CLI's identity. Verify again in the original environment before resuming.
