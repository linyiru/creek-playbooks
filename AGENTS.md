# Creek Playbooks — Agent Entry

For building, deploying, checking, changing, debugging, tuning, rolling back or operating a Creek app, follow [creek-mode](skills/creek-mode/SKILL.md). For questions about usage or sample requests, use [creek-help](skills/creek-help/SKILL.md) without editing or deploying.

- Respond in the user's language. Preserve commands, flags, paths and JSON keys.
- Build and test locally by default. Keep planning and audits read-only.
- Before cloud changes check `npx -y creek@latest whoami --json`. Creek Cloud publishing requires sign-in. Follow the [sign-in guide](skills/creek-mode/references/user-steps.md). Never request credentials in chat.
- A preview request or login alone never authorizes production. Respect the requested scope throughout.
- Verify published changes on the returned URL. Never weaken checks to claim completion.
