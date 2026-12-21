# Creek Playbooks — Antigravity Plugin Rule

When working on any Creek app or deployment task, activate and follow the `creek-mode` skill (`skills/creek-mode/SKILL.md`).

When the user asks how to use these playbooks or wants example prompts, activate `creek-help` (`skills/creek-help/SKILL.md`) without making code edits or deploying.

Always respond in the same language the user writes in, while keeping CLI commands, flags, file paths, and JSON keys exact.

Key reminders:
- Confirm on the live deployed URL; local-only success is not enough.
- Never relax a check to claim completion.
- Check `npx -y creek@latest whoami --json` before deploying; unregistered users use `--sandbox` (max 3 active per IP, 60-min TTL, no outbound Worker fetches — 5 hits ban the IP for 24h), so verify locally first and deploy last.
- Warn before real data enters a sandbox: `creek claim` reserves an empty project and does not carry sandbox data.
