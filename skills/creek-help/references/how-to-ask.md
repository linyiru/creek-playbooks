# How to Phrase a Request

You do not need to write a technical specification or memorize CLI flags. One to three plain sentences are enough for `creek-mode` to pick the right playbook.

## Include these three things when you can

1. **What you want to achieve.** Name the goal or symptom plainly.
2. **What counts as done.** Give something checkable (for example: "submitting the form saves a row and shows it after reload", "works cleanly on a phone screen", or "returns HTTP 200 with my event title").
3. **Any real constraint.** Mention things like "I have not signed up yet", "compare two visual styles first", "do not delete existing rows", or "just check whether Creek can do this — do not build yet".

## Skip these

- **Step-by-step tool commands.** You do not need to list which playbook or CLI flag to call; `creek-mode` sequences them for you.
- **Guessing the cause of a bug.** Describe what you saw and paste the error or screenshot instead, so diagnosis starts from real evidence.

## Quick examples

- Vague: "Make a website."
- Clear: "Build a single-page landing site for my weekend coffee pop-up with menu highlights and opening hours. Done means it is live on Creek and reads cleanly on a phone. I have not signed up yet."

- Vague: "My app is broken."
- Clear: "After submitting the RSVP form on my deployed URL, the new name does not appear after refreshing. Reproduce it live, find the cause, and verify after fixing."

For more copyable sentences by app type and task, see [`recipes.md`](recipes.md).
