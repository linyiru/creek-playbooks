# Bug Fix

**Scope:** Explain or fix a reported problem at the affected target. Explanation-only requests stay read-only.

1. **Classify before retrying.**
   - A production `timeout` goes to [ship](ship.md) step 6. Follow the existing ID.
   - For `sandbox_disabled`, `repo_deploy_requires_auth` or `not_authenticated`, explain the account requirement. Preserve local progress, offer [sign-in](../references/user-steps.md) if the user wants to publish and never switch targets. Stop on credential conflicts.
   - For `429` respect `Retry-After`. For old `active_sandbox_limit`, `sandbox_egress_blocked` or `ip_blocked` errors see [legacy links](../references/creek-facts.md#legacy-links). Do not reproduce a policy block or edit code because of it.
   - An explicitly expired old preview goes to [resume](resume.md).
2. Reproduce other failures safely at the original target. Record status, relevant headers, redacted error, trigger and expected result. For no URL use build output or CLI JSON. If only “broken” was supplied, check the known page before asking what happened.
3. Check `creek doctor --json` locally. For a local `502 Worker unavailable` inspect startup errors. For hosted failures inspect `doctor --last`, `deployments logs <id>` or `logs --errors --since 1h` with `--json` **(Requires `creek login`)**. Cached responses may have no Worker log. Check bindings, pending env changes, schema, caching and application logic. For diagnosis only, stop with findings.
4. Add a failing regression check and confirm it reproduces the defect. Test the strongest hypotheses, revert unsupported changes and verify the minimal fix locally.
5. If authorized to release, use [ship](ship.md). Repeat the original reproduction and regression checks against the live URL. Do not claim live recovery from local results.

**Evidence delivered:** Cause or blocker, redacted reproduction, before/after results, reverted attempts and verified live result for a released fix.
