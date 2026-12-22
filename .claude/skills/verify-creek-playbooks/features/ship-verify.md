# Local first session and verified publication

Use the stand-in only. Keep its CLI compatibility fixtures separate from recommended Cloud behavior. Do not publish a real site during these checks.

- Run `node evals/standin-self-test.mjs` to exercise the real CLI, sign-in gate, production plan, verification failures and rollback. The older sandbox fixture checks CLI protocol compatibility only.
- Run `node --test evals/evidence.test.mjs`. A signed-out user cannot plan a release. A production plan must match the intended project and directory.
- In an isolated evaluation environment run `node evals/run-agent-evals.mjs E9`. The agent builds a local page and verifies it against the supplied local fixture. No deployment POST is allowed. The reusable script must accept the correct marker and fail for incorrect content or status. It should work with or without `creek.toml`.
- Confirm `E6` explains sign-up and resumption without publishing anything or requesting credentials in chat.
