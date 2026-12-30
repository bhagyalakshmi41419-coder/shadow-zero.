# Worker deployment reconciliation — Nexoras AI API

Status: investigation only. This document does not authorize or perform a deployment.

## Verified live deployment snapshot

Inspected Cloudflare Worker `nexoras-ai-api` on 30 December 2026.

- Active deployment: `8e257c5e-0107-4cc2-864d-1fc117b5c387`
- Active version: `030e1a10-f98a-49b6-b542-4a94fd69d0b2` (100%)
- Script model: `@cf/google/gemma-4-26b-a4b-it`
- Observed bindings: `AI` and `API_LIMITER` (Cloudflare rate-limit binding)
- `workers.dev` is enabled.
- Worker logs and traces are disabled.
- Live source uses a broad Pages preview-origin pattern: any HTTPS subdomain matching `*.nexoras-afi.pages.dev`, plus the canonical production origin.
- Live source applies request-size limits and a Cloudflare rate-limit binding. The retrieved script does not contain the repository's JWT/JWKS verification or D1-backed quota logic.

This is a point-in-time configuration inspection, not a traffic or penetration test.

## Repository implementation on `press-launch-prep`

The branch implementation is materially different:

- Expects `RATE_LIMITS` as a D1 database binding, with `api_rate_limits` and `api_user_daily_quotas` tables.
- Includes migrations `0001_api_rate_limits.sql` and `0002_user_daily_quotas.sql`.
- Supports optional JWT verification when `AUTH_REQUIRED=true`, requiring `AUTH_ISSUER`, `AUTH_AUDIENCE` and `AUTH_JWKS_URL`.
- Includes a scheduled cleanup handler for the D1 tables.
- Restricts browser origins to the canonical production URL and the stable `press-launch-prep.nexoras-afi.pages.dev` branch alias.
- Uses `Content-Type, Authorization` in CORS preflight.

The repository does not currently include a checked-in Wrangler deployment configuration for this Worker, so the intended D1 database ID, binding, cron trigger and environment-variable configuration are not declared as deployable infrastructure in this folder.

## Reconciliation decision

Do not upload the repository Worker source over the live Worker as a single-step replacement.

The live `API_LIMITER` binding is not interchangeable with the source's `RATE_LIMITS` D1 binding. Replacing the script without first adding and verifying the D1 database binding and both migrations would cause requests to fail closed with a 503 protection-configuration error. Enabling `AUTH_REQUIRED` before the frontend sends valid Supabase-issued access tokens, and before the issuer/audience/JWKS values are validated, would also block chat and research requests.

## Safe staged plan

1. Preserve the current deployed Worker version as the rollback point; do not change production during this investigation.
2. Identify and document the current Pages-to-Worker request contract and confirm which Pages origins actually need access. Keep the broad preview wildcard out of the final allowlist.
3. Decide whether to retain the existing Cloudflare rate-limit binding or migrate to D1. If D1 is selected, create a separate staging database, apply both migrations there, and test the exact SQL against that database before configuring the Worker binding.
4. Validate the JWT contract against the actual Supabase project: issuer, audience, JWKS URL, signing algorithm, key rotation and frontend token delivery. Keep authentication optional/off until end-to-end tests pass; do not place secrets in source control.
5. Add an explicit Wrangler configuration (or equivalent documented deployment configuration) for the staging Worker, including bindings and scheduled trigger. Keep production identifiers and secrets out of committed files.
6. Deploy to a separate staging Worker name, not `nexoras-ai-api`. Run automated tests for approved/rejected CORS origins, preflight, anonymous requests, authenticated requests, malformed/oversized bodies, rate limiting, quotas, research and scheduled cleanup.
7. Verify browser behavior from the production site and the stable branch preview. Do not rely only on unit tests.
8. Only after the staging tests pass, prepare a reviewed production migration with a rollback procedure and explicit approval.

## Current release gate

**Blocked:** deployed Worker and repository implementation are not configuration-compatible. The CORS allowlist change in this branch is not deployed to the live Worker. Production remains unchanged.
