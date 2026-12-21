# Using creek-playbooks in Antigravity

Antigravity (`agy`) reads the canonical `skills/` directory through either workspace auto-discovery or native plugin installation.

## Option 1: Open the folder (no install)

Clone `lipowen/creek-playbooks` and open it in Antigravity.

- [`AGENTS.md`](../../AGENTS.md) loads the entry rules automatically.
- [`.agents/skills.json`](../../.agents/skills.json) registers `skills/` so `creek-mode` and `creek-help` appear in the workspace skill list without installing a plugin.

## Option 2: Install as a native `agy` plugin

The repository root includes [`plugin.json`](../../plugin.json) and [`rules/AGENTS.md`](../../rules/AGENTS.md) alongside `skills/`.

```bash
agy plugin install .
```

## Local verification

```bash
agy plugin validate . --json
agy plugin list
```

`agy plugin validate` reports zero errors and one expected warning about root `AGENTS.md`: installed plugins read `rules/AGENTS.md`, while root `AGENTS.md` remains for no-install workspace sessions across all tools.
