# Change

**Scope:** Edit an existing app while preserving behavior and data. Carry the user's local, review or release scope throughout.

1. Make a [save point](../references/project-notes.md). For undo follow its undo instructions. Use [rollback](rollback.md) only for requested live recovery.
2. Establish a baseline at the requested target using [verify](verify.md). Inspect test scripts for external effects. Check styles in the browser. If an old link has expired use the local version. Record any gaps.
3. Make the smallest edit. Write forward-compatible migrations and test them against local fixtures with existing rows. Apply all local checks, build and verify both old and new behavior **before any production write**. Preserve the original assertions. For a local change stop here.
4. **Production only (Requires `creek login`).** Confirm the project, access and deployment plan in [ship](ship.md) steps 1–4. Explain schema effects separately. Require authorization for live data changes, and a backup and recovery plan for destructive changes. Preview with `npx -y creek@latest db migrate --project <slug> --dry-run --json`. Stop on unexpected changes. With `[release] migrations = true` let the release apply them. Otherwise run `npx -y creek@latest db migrate --project <slug> --json` only after those checks, immediately before the approved release.
5. Complete [ship](ship.md) and re-run the baseline and new checks on the published URL. Report partial changes if publication fails after a migration. A code rollback leaves the schema in place.

**Evidence delivered:** Baseline, local build, old and new checks, applicable migration plan and result, and verified live URL for published changes.
