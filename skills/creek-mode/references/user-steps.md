# Steps Only the User Can Do

Some steps cannot be done by an agent. Give the user the exact steps below in their language, one step at a time, then wait. Never leave it at "run `creek login`".

## Sign in to Creek

**Do not run `creek login` yourself.** Without an interactive terminal it stops with `interactive_login_unsupported`, and its hint suggests `--token <KEY>`. Do not follow that hint, and never ask the user to paste an API key or password into the chat.

First say in one sentence why an account is needed for this step. Then give:

1. Open a terminal window:
   - Claude Code desktop app: click **Terminal** at the top of the session or press `` Ctrl+` ``. If login reports `interactive_login_unsupported` there, use the computer's own terminal below
   - macOS: press `Cmd + Space`, type `Terminal`, press Enter
   - Windows: open the Start menu, type `PowerShell`, press Enter
2. Paste this line and press Enter:
   ```bash
   npx -y creek@latest login
   ```
3. A browser page opens. Sign in or create an account there.
4. When the terminal says you are signed in, come back and say "done".

Afterwards run `npx -y creek@latest whoami --json` yourself, confirm the account with the user, and continue the task from where it stopped. The sign-in is saved for the whole computer, so the folder does not matter.

If it does not work:

| The user sees | Meaning | Next |
|---|---|---|
| `command not found: creek`, or `creek` is not recognized | They typed `creek login` without `npx` | Use the full line from step 2 |
| `command not found: npx`, or `npx` is not recognized | Node.js is missing, or the terminal was open during its installation | Install the LTS version from [nodejs.org](https://nodejs.org), then open a new terminal |
| PowerShell says running scripts is disabled | Windows blocks `npx.ps1` | Use `npx.cmd -y creek@latest login` |
| No browser page opens | The browser was blocked | Open the address shown in the terminal |
| Signed in, but `whoami` says `not_authenticated` | The page was closed early, or it was a cloud session or another computer | Repeat on the computer this session runs on |

## Enter a secret (API key, password, token)

Do not ask for the value in chat, and do not put it in a command you run: both keep a copy of it.

1. The user signs in at [app.creek.dev](https://app.creek.dev), opens the project, and opens its environment variables page.
2. They add the exact name you give them (for example `RESEND_API_KEY`), paste the value there, and save. If the project has branch previews, limit the variable to production unless previews need it.
3. They come back and say "done".

Then confirm that the **name** exists with `npx -y creek@latest env ls --project <slug> --json`, and deploy: a new value only takes effect on the next deploy.

If the user already pasted a secret into the chat, do not repeat it. Tell them to create a new key at the service that issued it and to delete the old one.

## Cost questions

Do not state from memory that an account, or anything beyond the sandbox, is free. Say that trying a sandbox needs no account and no payment, and send the user to [creek.dev/pricing](https://creek.dev/pricing) for current plans before they sign up.
