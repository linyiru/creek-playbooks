# Using creek-playbooks in Cursor

Cursor uses the canonical `skills/` directory through either zero-install folder rules or its plugin manifest.

## Option 1: Open the folder (no install)

Clone `lipowen/creek-playbooks` and open the folder in Cursor. Cursor loads [`AGENTS.md`](../../AGENTS.md), which directs the agent to [`skills/creek-mode/SKILL.md`](../../skills/creek-mode/SKILL.md) and [`skills/creek-help/SKILL.md`](../../skills/creek-help/SKILL.md).

## Option 2: Load as a Cursor plugin

[`.cursor-plugin/plugin.json`](../../.cursor-plugin/plugin.json) exposes `./skills/` directly without duplicating files.

- Point Cursor's plugin loader at `github.com/lipowen/creek-playbooks`, or at a local checkout.

## Local verification

```bash
node scripts/validate.mjs
```

Confirm `creek-mode` and `creek-help` appear in Cursor's active skills or rules panel after opening the folder or loading the plugin.
