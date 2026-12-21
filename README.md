# creek-playbooks

Intent-routed playbooks for building, deploying, verifying, fixing, tuning, and operating apps on [Creek](https://creek.dev) — for all Creek users, whether registered or unregistered.

All instructions are written in English. Agents are instructed to reply in whatever language you write in, while keeping CLI commands, flags, file paths, and JSON keys exact.

This repository is self-contained: you do not need to install `solcreek/skills` separately. All required Creek CLI facts, auth boundaries, sandbox limits, and known gotchas live in [`skills/creek-mode/references/`](skills/creek-mode/references/creek-facts.md).

## Playbooks

Ask in plain language. [`creek-mode`](skills/creek-mode/SKILL.md) identifies your intent, checks your login state with `creek whoami --json`, and runs the matching playbook:

| Playbook | When to use it | Needs `creek login`? |
|---|---|---|
| [`start`](skills/creek-mode/playbooks/start.md) | Turn a sentence or two into the smallest working first version, or check whether Creek can run an idea | Depends on features |
| [`prototype`](skills/creek-mode/playbooks/prototype.md) | Compare 2–3 throwaway visual or interaction options behind one switcher before committing | No |
| [`ship`](skills/creek-mode/playbooks/ship.md) | Deploy verified code (`--sandbox` when unregistered, `--prod` when logged in) and inspect `proof` | No for sandbox, yes for prod |
| [`verify`](skills/creek-mode/playbooks/verify.md) | Test the live URL, run a real write-then-read, save a re-runnable check script, inspect mobile & secret exposure | No |
| [`change`](skills/creek-mode/playbooks/change.md) | Pin live behavior before editing, keep old data safe with migrations, and rerun checks after deploy | Yes for `db migrate` |
| [`bug-fix`](skills/creek-mode/playbooks/bug-fix.md) | Reproduce on the deployed URL, gather evidence, classify the failure, fix minimally, and re-verify | Yes for `logs` / `doctor --last` |
| [`perf`](skills/creek-mode/playbooks/perf.md) | Measure a live baseline, apply the cheapest effective fixes first, and revert anything without measured gain | Optional (`metrics` needs login) |
| [`rollback`](skills/creek-mode/playbooks/rollback.md) | Restore the previous active production deployment first, then investigate the broken version | Yes (2+ prod deploys) |
| [`operate`](skills/creek-mode/playbooks/operate.md) | Query/fix/export D1 data, manage env keys, configure custom domains, or delete a project | Yes |

Not sure how to phrase a request? Use [`creek-help`](skills/creek-help/SKILL.md) for prompting guidance and copyable example sentences in [`references/recipes.md`](skills/creek-help/references/recipes.md).

## Usage across tools

One canonical `skills/` directory serves every tool:

- **No install (Cursor, Claude Code, Antigravity):** Open this repository folder in your tool. [`AGENTS.md`](AGENTS.md) (and [`CLAUDE.md`](CLAUDE.md) for Claude Code) activates `creek-mode` automatically.
- **Cursor:** See [`docs/adapters/cursor.md`](docs/adapters/cursor.md) (`.cursor-plugin/plugin.json`).
- **Claude Code:** See [`docs/adapters/claude-code.md`](docs/adapters/claude-code.md) (`.claude-plugin/plugin.json` and `CLAUDE.md`).
- **Antigravity:** See [`docs/adapters/antigravity.md`](docs/adapters/antigravity.md) (`plugin.json`, `rules/AGENTS.md`, and `.agents/skills.json`).

Start with [`docs/quickstart.md`](docs/quickstart.md) if you are new to Creek. If you are running a live group session over shared Wi-Fi, read [`docs/instructor-notes.md`](docs/instructor-notes.md) first.

## Validation

```bash
node scripts/validate.mjs
```

If Antigravity CLI (`agy`) is installed, also run:

```bash
agy plugin validate . --json
```

Expect zero errors and a single intentional warning about root `AGENTS.md`: plugins load rules from `rules/AGENTS.md`, while root `AGENTS.md` stays in place for no-install workspace sessions.

## License

Apache 2.0 — see [`LICENSE`](LICENSE).
