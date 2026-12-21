# Changelog

All notable changes to `creek-playbooks` are documented in this file.

## 0.1.0 — 2026-12-21

Baseline verified against `solcreek/creek` `main` (`8fc7d389`, `@solcreek/cli@0.4.59`).

### Added

- Intent-routed entry skill [`creek-mode`](skills/creek-mode/SKILL.md) with language-matching rule and shared operating rules (distinct from `solcreek/skills`'s `creek` skill).
- Nine self-contained playbooks under `skills/creek-mode/playbooks/`: `start`, `prototype`, `ship`, `verify`, `change`, `bug-fix`, `perf`, `rollback`, and `operate`.
- Self-contained Creek reference docs: `creek-facts.md` (sandbox caps, outbound egress 403 / 5-hit 24h IP ban, edge caching, `claim` empty-project caveat, `--yes` ToS prompt in PTYs, `db migrate`, `metrics` scope, `doctor`/`dev` notes) and `auth-matrix.md`.
- Guidance skill [`creek-help`](skills/creek-help/SKILL.md) with `how-to-ask.md` and copyable `recipes.md`.
- Cross-tool adapters using one canonical `skills/` tree: root `AGENTS.md`, `CLAUDE.md`, `plugin.json`, `rules/AGENTS.md`, `.agents/skills.json`, `.cursor-plugin/plugin.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`.
- Tool-agnostic documentation: `README.md`, `install.md`, `CONTRIBUTING.md`, `docs/quickstart.md`, `docs/instructor-notes.md`, and four balanced adapter guides under `docs/adapters/`.
- Zero-dependency static validator (`scripts/validate.mjs`) and local stand-in eval harness (`evals/standin-server.mjs`, `evals/standin-self-test.mjs`, `evals/run-agent-evals.mjs`).

### Verified

- `node scripts/validate.mjs` passes across manifests, frontmatter, playbook structure, relative links, audience wording, and originality checks.
- `evals/standin-self-test.mjs` passes 5/5 against real `@solcreek/cli@0.4.59`.
- Behavioral scenarios `E1`–`E5` pass 5/5 in isolated sessions against the local stand-in server.
- Unregistered D1 smoke test verified live on `creeksandbox.com` (`proof.ok: true`, `creek verify --contains`, live write-then-read with `Cache-Control: no-store`, and `check-live.mjs`).
