# Using creek-playbooks in Claude Code

Claude Code uses the same canonical `skills/` directory via [`CLAUDE.md`](../../CLAUDE.md) and [`.claude-plugin/plugin.json`](../../.claude-plugin/plugin.json).

## Option 1: Open the folder (no install)

Clone `lipowen/creek-playbooks` and launch Claude Code inside it. [`CLAUDE.md`](../../CLAUDE.md) points directly to [`AGENTS.md`](../../AGENTS.md) and [`skills/creek-mode/SKILL.md`](../../skills/creek-mode/SKILL.md).

## Option 2: Load as a Claude Code plugin

[`.claude-plugin/plugin.json`](../../.claude-plugin/plugin.json) declares the plugin metadata alongside `./skills/`.

- While the repository is private, use a local checkout with Option 1 or point Claude Code's local plugin marketplace at the checkout path.
- Once published publicly, it can be added as a plugin source or installed via `npx skills add lipowen/creek-playbooks`.
