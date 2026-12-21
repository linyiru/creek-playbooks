# Using creek-playbooks in Other Agents

`creek-playbooks` follows the open [Agent Skills](https://agentskills.io) standard and works in Codex, Windsurf, Cline, GitHub Copilot, Gemini CLI, OpenCode, and any tool that reads `AGENTS.md`.

## Option 1: Open the folder (no install)

Clone `lipowen/creek-playbooks` and open the folder in your agent:

```bash
git clone https://github.com/lipowen/creek-playbooks.git
```

[`AGENTS.md`](../../AGENTS.md) directs the agent to [`skills/creek-mode/SKILL.md`](../../skills/creek-mode/SKILL.md) for Creek tasks and [`skills/creek-help/SKILL.md`](../../skills/creek-help/SKILL.md) for usage and prompting help.

## Option 2: Install via Agent Skills CLI

Tools compatible with `skills` can install directly from the repository (or from a local clone while the repository is private):

```bash
npx skills add lipowen/creek-playbooks
# Or globally across all projects:
npx skills add lipowen/creek-playbooks -g
```

## Local verification

```bash
npx skills list
node scripts/validate.mjs
```

Confirm both `creek-mode` and `creek-help` appear in the installed skill list (or validate cleanly in the checkout).
