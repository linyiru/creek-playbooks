# Using creek-playbooks in Cursor

Cursor can use `creek-playbooks` in two ways without duplicating any files from `skills/`.

## Option 1: Open the folder (no install)

Clone `lipowen/creek-playbooks` and open the folder in Cursor. Cursor reads [`AGENTS.md`](../../AGENTS.md), which directs the agent to [`skills/creek-mode/SKILL.md`](../../skills/creek-mode/SKILL.md) and [`skills/creek-help/SKILL.md`](../../skills/creek-help/SKILL.md).

## Option 2: Load as a Cursor plugin

This repository includes [`.cursor-plugin/plugin.json`](../../.cursor-plugin/plugin.json), which exposes `./skills/` directly.

- While the repository is private, load it from a local checkout path in Cursor's plugin settings (or keep using Option 1).
- Once published publicly, install it via Cursor's plugin loader pointing to `github.com/lipowen/creek-playbooks`.
