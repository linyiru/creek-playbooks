# Change

**Scope:** Edit an existing app while preserving behavior and data. Carry the user's local, review or release scope throughout.

1. Make a [save point](../references/project-notes.md). For undo follow its undo instructions. Use [rollback](rollback.md) only for requested live recovery.
2. Establish a baseline at the requested target using [verify](verify.md). Inspect test scripts for external effects. Check styles in the browser. If an old link has expired use the local version. Record any gaps.
3. Make the smallest edit. For schema changes, write forward-compatible migrations and test them against local fixtures with existing rows. Apply all local checks, build and verify both old and new behavior **before any production write**. Preserve the original assertions. For a local change stop here.
4. **Production only (Requires `creek login`).** Confirm the project, access and deployment plan in [ship](ship.md) steps 1–4. Complete the project and secret checks in ship step 5 before any migration. If there are no pending schema changes, skip migrations and go to step 5 below.
   - For an existing database, explain schema effects separately. Require authorization for live data changes, and a backup and recovery plan for destructive changes. For a new database follow [first release provisioning](../references/creek-facts.md#production-data) and skip manual commands until the database exists.
   - Run migration commands **from the selected app directory** (the dry-run `cwd`, including the monorepo subdirectory). `--project` selects the remote project only. Preview with `npx -y creek@latest db migrate --project <slug> --dry-run --json`. Stop on unexpected changes.
   - With `[release] migrations = true` let the release apply them. Otherwise run `npx -y creek@latest db migrate --project <slug> --json` only after those checks, immediately before the approved release. Return to the original preflight directory for deployment and reuse its `--path` if present.
5. Resume [ship](ship.md) at step 6 after all prerequisites pass and re-run the baseline and new checks on the published URL. Report partial changes if publication fails after a migration. A code rollback leaves the schema in place.

**Evidence delivered:** Baseline, local build, old and new checks, applicable migration plan and result, and verified live URL for published changes.
