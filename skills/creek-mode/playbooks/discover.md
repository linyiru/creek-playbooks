# Discover

**Scope:** Guide an undecided or non-technical Creek user step by step in plain language — one question at a time — to turn a vague idea into a smallest-viable first-version brief and Creek plan before handing off to `prototype` or `start`.

## Interview rules

- **Ask only one short question per turn.** Give 2–4 everyday options plus an open "or describe it in your own words" option. Never send a questionnaire with multiple questions at once.
- **Skip details the user already gave.** Never re-ask something already answered. Reach a clear brief in **at most 4 turns**.
- **Avoid engineering jargon in questions.** Do not mention `D1`, `R2`, `KV`, `Workers`, `SSR`, `wrangler`, `migrations`, or `egress` during the interview. Translate the user's plain answers into Creek capabilities behind the scenes.
- **Stay read-only until confirmed.** Do not create files, edit code, run builds, or deploy during discovery.

## Progressive flow (up to 4 turns)

1. **Who and when.** Ask who will use the site or tool and when they open it (for example: showcase info to visitors, collect sign-ups or feedback, or a small helper tool for yourself).
2. **One core action.** Ask what single action version 1 must do well first. Set extra wishes aside under "later" so the first version stays small and shippable.
3. **Memory, privacy, and outside services (only ask what is still unknown).** Translate internally against [`../references/creek-facts.md`](../references/creek-facts.md):
   - Should entries stay saved after reloading the page? (Decides static vs persistent storage.)
   - Should submitted entries be visible to everyone or only to the owner? (Prevents accidentally exposing emails, phone numbers, or private notes.)
   - Does it need to send emails, connect to AI, or fetch live data from another website? (If unregistered and the answer is yes, explain in plain words that an account login is required before deploying — or offer a simpler first version that works without signing up.)
4. **Plain-language brief and handoff.** Run `npx -y creek@latest whoami --json` quietly if helpful, then present a brief under 10 lines covering:
   - One-sentence goal
   - Version 1 scope (2–3 concrete actions) and what waits for later
   - Checkable "done" criteria
   - Creek path: free 60-minute preview without signing up vs permanent app after `creek login` (if saving data without signing up, state plainly that previews expire after 60 minutes and claiming a project creates an empty project without carrying preview data over)
   Offer two clear choices to continue: build version 1 now ([`start.md`](start.md)) or compare 2–3 layout options first ([`prototype.md`](prototype.md)).

**Evidence delivered:** A concise plain-language brief (goal, v1 scope and exclusions, checkable done criteria, and Creek capability/login fit), zero files modified or deployed, and the user's chosen next step (`start` or `prototype`).
