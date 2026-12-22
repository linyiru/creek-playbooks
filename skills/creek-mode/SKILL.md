---
name: creek-mode
description: >-
  Use when a Creek user wants to build, prototype, deploy, verify, modify,
  debug, tune performance, roll back, resume, automate deploys for, or operate an
  app on Creek (registered or unregistered). Routes the request by intent to a dedicated playbook and
  enforces live-URL verification and sandbox safety rules.
---

# Creek Mode

Single entry point for Creek workflows. Identify what the user is trying to accomplish, check their authentication status early, open the matching playbook under `playbooks/`, and carry it through to live-URL evidence.

## Language rule

Always respond in the same language the user writes in. Keep CLI commands, flags, file paths, environment variable names, error codes, and JSON keys exact and untranslated.

## Decide the scope first

Classify the requested deliverable first. In a Creek workspace, app questions may omit the word Creek. Testing controls on phones, making design mockups, debugging and configuring services are all app tasks, even when phrased as questions.

- **Unrelated** — Skip this skill for requests outside Creek software.
- **Prompt** — For sample wording or instructions on using these playbooks, use [creek-help](../creek-help/SKILL.md) and stop. A sample request to deploy or roll back is still a request for wording.
  Questions asking what the sandbox, `creek login`, or its cost means, or what you just did in this app, are also Prompt. A question about an error code the app received is a Task, even when it asks for an explanation. General questions about how Creek works (environments, previews, config files) are Prompt. Translating or defining the English word “creek” is Unrelated.
- **Task** — For feasibility, planning or an audit only, read the relevant playbook and report findings. Do not edit files, run a build, deploy or mutate remote state.
  For an action, choose the route below. Honor explicit limits such as local-only or preview-only throughout all handoffs. Vague or undecided ideas asking for step-by-step guidance go to `discover` (read-only until the user confirms). Feasibility goes to start. An error code or unexpected app behavior goes to bug-fix. A site made on an earlier day that no longer opens goes to resume. A request to restore production immediately takes priority. Adding a field goes to change, editing stored records goes to operate.

Examples of scope decisions

| Request | Scope |
|---|---|
| “Give me wording I can paste into my agent to add a field” | Prompt |
| “Add a field to my app” | Task |
| “幫我看手機版的導覽列有沒有被遮住” | Task |
| “Can I build this without signing up?” | Task, read-only |
| “I want to make something but have not decided what. Guide me” | Task, read-only |
| “sandbox 是什麼意思？” / “What did you just do?” / “Does signing up cost money?” | Prompt |
| “What is `creek login` and how do I do it?” / “`creek login` says command not found” | Prompt |
| “昨天的網站打不開了” | Task |
| “What is the difference between a preview and production on Creek?” | Prompt |
| “Deploy this repo to production, do not change my code” | Task |
| “Explain how a river forms” | Unrelated |

## Operating rules

1. **Confirm on the deployed URL.** A clean build or local preview never completes a deployment or fix. Verify against the live URL returned by Creek.
2. **Never weaken the check.** If verification fails, fix the problem or report the exact blocker. Do not remove assertions, widen timeouts blindly, or soften criteria to claim success.
3. **Check auth state early.** Run `npx -y creek@latest whoami --json` before picking a deploy target or calling account-only commands. Load [`references/auth-matrix.md`](references/auth-matrix.md) when unsure whether a command works without login.
4. **Protect the unregistered sandbox budget.** Every `creek deploy --sandbox` creates a brand-new sandbox, and the CLI has no delete-sandbox command (the sandbox API does, see [`references/creek-facts.md`](references/creek-facts.md)). One IP may hold at most **3 active sandboxes** for **60 minutes**. Worker-side outbound `fetch()` calls to external hosts are blocked (`403 sandbox_egress_blocked`), and **5 blocked calls ban the originating IP for 24 hours**. Confirm builds and logic locally first, then deploy last.
5. **Warn before real data enters a sandbox.** Sandboxes expire after 60 minutes, and `creek claim <sandboxId> [--name <slug>]` reserves an **empty project only** — it does not promote the sandbox deployment or copy ephemeral D1 data. Say this clearly before a user relies on sandbox data, in plain words a non-developer follows (see [`sandbox-and-account.md`](../creek-help/references/sandbox-and-account.md)).
6. **Follow Creek conventions, not raw Cloudflare habits.** Read [`references/creek-facts.md`](references/creek-facts.md) before running CLI commands, configuring `creek.toml`, or diagnosing platform errors. A project that already has a wrangler config can deploy as it is: do not rewrite it to `creek.toml` unless the user wants that. Never add bindings to a wrangler config by hand to get Creek resources, never run `wrangler d1 create`, never maintain separate sandbox vs production code paths, and never duplicate DB schemas across local and prod files.
7. **Always pass explicit deploy flags.** Non-interactive runs reject bare `creek deploy`. Follow the [ship preflight](playbooks/ship.md) with the requested target. Stop on ambiguous credentials or a blocked plan. When a production deploy times out, wait on its deployment ID instead of deploying again. Keep previews on `--sandbox` even when logged in. Production requires login and production intent.
8. **Mark login-only steps clearly.** When an unregistered user hits a step requiring `creek login`, stop that step, explain why login is needed, and offer the safe alternative when one exists. You cannot sign in for the user: give them the steps in [`references/user-steps.md`](references/user-steps.md). Use the same file for API keys and passwords, which must never be requested in chat.
9. **Keep the work findable and undoable.** Build in the app's own folder, make a save point before editing a working app, and keep `CREEK-NOTES.md` current after each deploy. Follow [`references/project-notes.md`](references/project-notes.md). Skip all of this for a [deploy-only request](playbooks/ship.md#deploy-only-requests).
10. **Close in plain words.** Start the final message with what the user can use: the link, one thing to try on it, when the link stops working (or that it stays), and one suggested next step. Avoid unexplained terms such as `proof`, `TTFB`, D1, or binding. Put the playbook's technical evidence after that, in a short section. For a deploy-only request, report just the URL, the deployment ID, and the check result.

## Intent routing

Match the user's request to the primary playbook below and follow its steps in order. If a request spans multiple stages, chain them (for example: `start` → `ship` → `verify`).

When the user explicitly asks to deploy and says not to change the code, use `ship`, not `migrate-to-creek` or `promote`. A report that something misbehaves is `bug-fix`, even if part of it works.

| User intent | Playbook | Summary |
|---|---|---|
| Idea is still fuzzy or user wants step-by-step questions to decide what to build (not a feasibility question about a named feature) | [`playbooks/discover.md`](playbooks/discover.md) | Read-only interview (one question per turn, max 4 turns, no jargon) into a v1 brief, then hand off to `prototype` or `start` |
| Wants a first working version from a short description, or asks "can Creek do X?" (specific feasibility check, read-only) | [`playbooks/start.md`](playbooks/start.md) | Restate goal, check capability/auth fit (read-only if just asking), build smallest local version, hand off to `ship` |
| Moving an existing app/repo from local or another hosting platform onto Creek (not a DB schema migration on an existing Creek app) | [`playbooks/migrate-to-creek.md`](playbooks/migrate-to-creek.md) | Audit framework/env/DB/outbound calls, map to `creek.toml` & adapter, run `doctor`, build, ship, verify |
| Coming back to an app from an earlier session: the site made yesterday or before no longer opens, its temporary link expired or is lost, wants to pick it up again without naming an edit, moved to another computer, or is handing the app to a colleague | [`playbooks/resume.md`](playbooks/resume.md) | Find the project, check the last link once (expired is not a bug), explain in plain words, hand off to `ship`, `promote`, or `change` |
| Unsure about layout, style, or interaction and wants to compare options | [`playbooks/prototype.md`](playbooks/prototype.md) | Build 2–3 throwaway variants behind one switcher in a scratch folder; result is a decision |
| Ready to deploy verified work live, including "just deploy this, do not change my code" | [`playbooks/ship.md`](playbooks/ship.md) | Local check → `whoami` → `deploy --dry-run` → explicit `--sandbox` or `--prod` → inspect `proof` |
| Wants every push to deploy by itself: GitHub connection, CI/CD, GitHub Actions, or pull request previews | [`playbooks/automate.md`](playbooks/automate.md) | Choose GitHub connection or CI key, explain that previews use production data, set up, prove with one real push |
| Wants the site to stay online instead of disappearing after an hour: graduating an unregistered sandbox app to a permanent production project | [`playbooks/promote.md`](playbooks/promote.md) | `login` + `doctor --auth --prod`, optional `claim` (empty project), create/attach/migrate resources, set env, deploy `--prod`, verify |
| Wants proof the live site works, mobile check, or pre-share safety check | [`playbooks/verify.md`](playbooks/verify.md) | Run `creek verify`, real write-then-read, save re-runnable check script, 375px check, secret/PII/SQL safety check |
| Adding fields/features or running database schema migrations on an existing Creek app; editing its text, colors, or sizes; or undoing the last edit | [`playbooks/change.md`](playbooks/change.md) | Save point, pin live behavior first, plan DB schema migration safely (`db migrate` if logged in), edit, ship, re-run checks |
| Deploy failed, app is broken, pasted error or screenshot, or stale data appears | [`playbooks/bug-fix.md`](playbooks/bug-fix.md) | Check known blocks before live reproduction, gather evidence, classify (code / config / rate limit or egress block), failing check first, minimal fix, verify live |
| App feels slow or heavy and needs tuning | [`playbooks/perf.md`](playbooks/perf.md) | Measure live baseline first, try cheapest remedies first, stop at target, revert if no measured gain |
| Production broke right after a deploy and needs immediate recovery | [`playbooks/rollback.md`](playbooks/rollback.md) | Restore previous active prod deployment first (`deployments` → `rollback`), verify recovery, hand broken ID to `bug-fix` |
| Managing live DB data (see who signed up, correct or delete one entry), API keys/env vars, custom domains (use my own address), exports, or deleting a project | [`playbooks/operate.md`](playbooks/operate.md) | Account-only operations with confirmation before destructive steps and post-action verification |

## References

- [`references/creek-facts.md`](references/creek-facts.md) — Verified Creek CLI (`0.4.59`) behavior, sandbox limits, caching rules, `claim` caveat, and known gotchas.
- [`references/auth-matrix.md`](references/auth-matrix.md) — Which Creek commands work unregistered vs require `creek login`.
- [`references/user-steps.md`](references/user-steps.md) — Steps only the user can do: signing in, entering secrets, checking prices.
- [`references/project-notes.md`](references/project-notes.md) — App folder, `CREEK-NOTES.md`, files to keep out of the public site, save points, and undo.
