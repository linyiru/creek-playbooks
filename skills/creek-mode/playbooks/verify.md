# Verify

**Scope:** Prove the requested behavior at its actual target. An inspection request stays read-only. Preserve all user criteria and existing assertions.

## Choose the checks

- **Focused check** — For “is the button visible on a phone?”, inspect that control in a real browser at the requested width (default 375px). Check overflow, clipping, overlap and reachability. Report what you observed. No script, deployment or unrelated data access.
- **Smoke** — For any release, check the returned URL with `npx -y creek@latest verify "<URL>" --json`. Include `--contains "<marker>"` for each expected server-rendered marker, one per call. Verify the actual page, including unexpected redirects. A 200 alone cannot prove content. The CLI checks response bytes. Use a browser for client-rendered text, computed styles and interactions.
- **Functional** — For features and fixes, repeat the baseline and exercise the changed behavior. For a published change include smoke checks. For a local task use the local app. On mobile inspect at 375px or the requested width. When a reusable test belongs in scope, save it in the existing suite or create `scripts/check-live.mjs` accepting a URL. Run it and confirm it fails on a missing marker or wrong response.
- **Release** — Before first public launch, wide sharing or changes affecting private data, include smoke, functional, mobile and the review below. Deploy-only requests keep their [no-edit and no-write limits](ship.md#deploy-only-requests). Report any coverage gaps.

## Data and release review

Treat production, PR previews and unknown data as read-only unless scoped writes are explicitly authorized. Inspect existing scripts for side effects. With permission, write a unique synthetic record, read it immediately and reload to confirm persistence and freshness. Remove only your own records when authorized. Otherwise report persistence as unverified.

Review the app's built assets, HTML, config and public responses for exposed credentials or personal details. Check intended permissions for admin and export routes using the project's tests. For a release, report live access control as **unverified** unless the project's approved read-only checks on the deployed URL confirm the expected signed-out behavior. Record the observed status or sign-in redirect, without collecting private data. Local or mocked tests alone cannot confirm live permissions. Confirm parameterized SQL, required fields, input length limits and appropriate cache headers. Never include personal records or credentials in reports.

If required browser access, data permissions or a live URL is missing, state exactly what remains unverified. Never replace a failed check with a weaker one.

**Evidence delivered:** Target and observed results, applicable live checks, test script and exit status if requested, and any gaps.
