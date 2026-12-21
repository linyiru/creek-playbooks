# Creek Playbooks — Agent Entry

For any task involving building, deploying, checking, changing, debugging, tuning, rolling back, or operating an app on Creek, read and follow [`skills/creek-mode/SKILL.md`](skills/creek-mode/SKILL.md) before taking action.

For questions about how to phrase a request, which playbook fits, or example prompts, read [`skills/creek-help/SKILL.md`](skills/creek-help/SKILL.md) and do not modify files or deploy.

## Core rules

- Always respond in the same language the user writes in. Keep CLI commands, flags, file paths, and JSON keys exact.
- Local-only success does not count as done. Verify on the deployed URL.
- Never weaken, remove, or skip a check just to declare completion.
- Run `npx -y creek@latest whoami --json` early to decide between `--sandbox` (unregistered) and `--prod` (registered).
- Unregistered users have strict sandbox limits: every `deploy --sandbox` creates a new sandbox, the CLI cannot delete old ones, one IP may hold at most 3 active sandboxes for 60 minutes, and Worker outbound `fetch()` requests are blocked (5 hits ban the IP for 24 hours). Confirm locally first and deploy last.
- Before a user stores real data in a sandbox, warn that `creek claim` reserves an empty project only and does not transfer sandbox data.
