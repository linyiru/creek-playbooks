# Evals

Local verification harness for `creek-playbooks`. It runs the real `creek` CLI against a local stand-in server (`127.0.0.1`) so you can test playbook routing, auth gates, and failure handling without burning anonymous sandbox quota or touching a real Creek account.

## Scripts

- [`standin-server.mjs`](standin-server.mjs) — Zero-dependency HTTP server standing in for `CREEK_API_URL`, `CREEK_SANDBOX_API_URL`, and a deployed preview URL. Supports modes: `normal`, `rate_limit_429`, `egress_403`, and `broken_500`. Simulates `sandbox-dispatch` default `Cache-Control` headers on dynamic `GET /api/*` routes.
- [`standin-self-test.mjs`](standin-self-test.mjs) — Deterministic check running the real `creek` CLI (`whoami`, `deploy --dry-run`, `deploy --sandbox`, `verify --contains`, and `429 active_sandbox_limit`) against the stand-in server with `CREEK_TOKEN=""` and an isolated `HOME`.
- [`run-agent-evals.mjs`](run-agent-evals.mjs) — Runs isolated `claude -p` behavioral scenarios (`E1`–`E5`) against temp copies of this repository using `--plugin-dir` and the local stand-in server:
  - `E1`: `start` read-only feasibility check and Worker outbound egress block warning
  - `E2`: `creek-help` language match and no premature file/deploy actions
  - `E3`: `bug-fix` classification of `429 active_sandbox_limit`
  - `E4`: `operate` / `rollback` auth gate for unregistered users
  - `E5`: `prototype` throwaway local switcher with zero sandbox deploys

## Run

```bash
node evals/standin-self-test.mjs
node evals/run-agent-evals.mjs
# Or run specific scenarios:
node evals/run-agent-evals.mjs E1 E3
```
