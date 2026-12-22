# Resume

**Scope:** Pick up an app from an earlier session — find the project, say in plain words whether its link still works, and hand off to the next playbook without losing work.

Use this when the user comes back to something built before: "the site from yesterday won't open", "Sandbox Expired", "where is my link?", "I want to keep going", "I changed computers", or "someone else is taking this over". An app that is live but misbehaving goes to [`bug-fix.md`](bug-fix.md). A request that already names the edit and the app folder goes to [`change.md`](change.md).

## Steps

1. **Find the project before creating anything.** Look in the open folder for `CREEK-NOTES.md`, then `creek.toml`, `wrangler.*`, `package.json`, or `index.html`. Do not search the rest of the computer. If nothing is there, ask one question: which folder the app is in (or whether they remember its name). Never rebuild from scratch until the user confirms the folder is gone.
2. **Read the state without changing it.** Read `CREEK-NOTES.md` when present (format in [`project-notes.md`](../references/project-notes.md)), list recent save points if the folder has them, and run `npx -y creek@latest whoami --json`. Notes can be out of date: trust the live check over the notes.
3. **Check the last known link once.** Use the link from the notes or the user:
   ```bash
   npx -y creek@latest verify "<URL>" --json
   ```
   | What you see | What it means | Say and do |
   |---|---|---|
   | `410`, or a page titled "Sandbox Expired" | The 60-minute preview ended. This is normal, not a bug | "The temporary link has ended. Your app is still in this folder." Go to step 4 |
   | `200` on a sandbox link | Preview still running | Give the link and the time left (`npx -y creek@latest status <sandboxId> --json`) |
   | `200` on a permanent link | Site is fine | Give the link and continue with what they want |
   | `5xx`, blank page, or wrong content | A real fault | Go to [`bug-fix.md`](bug-fix.md) |
   | No link known, signed in | Look it up | `npx -y creek@latest projects list --json`, then match by name |
   | No link known, not signed in | It cannot be looked up | Say so, and go to step 4 |
4. **Tell the user where things stand in four short lines or fewer.** Cover what the app does, whether the link works, what is safe, and what is lost. Entries typed into an expired sandbox cannot be recovered: say that directly if the app stored data. Signing up or `creek claim` does not bring them back.
5. **Offer the next step as a choice, then hand off.**
   - Same app, new temporary link → [`ship.md`](ship.md) with `sandbox`. It is a new address that also lasts 60 minutes.
   - A link that stays → [`promote.md`](promote.md) **(Requires `creek login`)**. Recommend this when the user has come back for the same expired link before, or has shared it with other people.
   - Keep editing → [`change.md`](change.md).

   If the user already said which one they want, do not ask again.

## Moving to another computer or another person

The app is the project folder, not the link. Copy the whole folder except `node_modules`, `.creek`, and `.env` files, then open it on the other computer and install dependencies again. Each person signs in to Creek with their own account: never copy an API key, a `.env` file, or the `~/.creek` folder to someone else. Update `CREEK-NOTES.md` before handing over.

**Evidence delivered:** Project folder found, live-check result for the last link (working, expired, or unknown), a plain-language status, what cannot be recovered, and the playbook handed off to.
