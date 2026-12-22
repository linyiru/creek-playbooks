# Instructor Notes (Live Group Sessions)

Operational notes for facilitators running a live workshop or classroom session where many unregistered attendees deploy to Creek over a shared venue network. This file is for organizers only and is separate from user-facing playbook prose.

## Two shared-IP hazards to plan around

Verified against `solcreek/creek` `origin/main` (`8fc7d389`):

1. **Shared Wi-Fi quickly hits the anonymous sandbox cap (`429`).**
   - `packages/sandbox-api/src/routes.ts:36, 278-292` enforces `MAX_ACTIVE_SANDBOXES_PER_IP = 3` (60-minute TTL) and hourly deploy limits (`5/hr` CLI/unverified, `15/hr` verified agent).
   - Every `creek deploy --sandbox` creates a new sandbox, and the CLI has no delete-sandbox command. The API can end one early: `curl -X DELETE https://sandbox-api.creek.dev/api/sandbox/<sandboxId>` from the same network frees its slot (`routes.ts:492-521`). Everyone on the venue Wi-Fi shares that IP, so check the ID before deleting.
   - Four unregistered attendees sharing one venue NAT IP will trigger `429 active_sandbox_limit` almost immediately.

2. **Worker outbound fetches can ban the entire venue IP for 24 hours (`403`).**
   - `packages/sandbox-outbound/src/index.ts:8-9, 98-112` blocks every Worker-side outbound `fetch()` in anonymous sandboxes with `403 sandbox_egress_blocked`.
   - After **5 blocked outbound requests** (`OUTBOUND_BLOCK_THRESHOLD = 5`), the originating IP is written to `blocked_ip` for **24 hours** (`IP_BLOCK_TTL_SECONDS = 86_400`).
   - One unregistered app that repeatedly hits an external API from its Worker can lock out everyone else on the same Wi-Fi.

## Practical session mitigations

- **Prefer registered accounts when possible:** Check current plans at [creek.dev/pricing](https://creek.dev/pricing) first, then ask attendees to create a Creek account and run `npx -y creek@latest login` beforehand so their deploys go to production without the shared-IP sandbox cap or egress block.
- **Fallback for unregistered attendees:** Have them switch to a mobile hotspot (separate IP per device), keep apps free of Worker-side external API calls during unregistered exercises, and verify builds locally before running `creek deploy --sandbox --json` once at the end.
- **Keep a quick escape hatch ready:** Monitor for `429` or `403 ip_blocked` during the session and direct affected attendees straight to `creek login` or a personal hotspot.
- **Flag upstream UX improvement for `solcreek/creek`:** Consider adding a **"replace previous sandbox on redeploy"** option (or a delete-sandbox CLI command) in Creek so iterating on a single project does not consume all 3 active sandbox slots per IP, plus an optional time-limited workshop pass token in `sandbox-api` for live events.
