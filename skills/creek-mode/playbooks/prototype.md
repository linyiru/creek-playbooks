# Prototype

**Scope:** Produce 2–3 throwaway visual or interaction options behind one switcher so the user can decide a direction before building the real app.

## Steps

1. **Name the single decision.** State what the prototype resolves (layout, visual style, density, or interaction flow). If the direction is already clear, skip prototyping and run [`start.md`](start.md) or [`change.md`](change.md).
2. **Isolate the draft.** Create the throwaway files in a dedicated scratch folder (separate from production app code). Use the lightest stack that renders the options cleanly — no database, no auth, no abstractions, no migrations.
3. **Put all options behind one switcher.** Build 2–3 genuinely distinct variants accessible via labeled toggle buttons or a keypress so the user can compare them side by side in the same viewport.
4. **Preview locally to protect sandbox quota.** Run the draft locally and inspect each variant (take screenshots or log interaction results when browser/CLI tools allow). Do **not** run `creek deploy --sandbox` for a throwaway prototype unless the user specifically asks for a shareable link, since unregistered IPs share a 3-sandbox / 60-minute cap.
5. **Present tradeoffs and recommend one.** Summarize how each option differs, what each sacrifices, and which one best fits the user's goal. State plainly that the scratch files are disposable and wait for the user's pick before moving to [`start.md`](start.md) or [`change.md`](change.md).

**Evidence delivered:** Scratch directory path, concise comparison table of the 2–3 variants, screenshots or observed interaction notes for each option, a clear recommendation, and confirmation that the draft is throwaway.
