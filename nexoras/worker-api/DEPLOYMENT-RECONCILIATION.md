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

- Prefers `RATE_LIMITS` as a D1 database binding when configured, with `api_rate_limits` and `api_user_daily_quotas` tables.
- Now also supports the existing Cloudflare `API_LIMITER` binding as a fallback for anonymous/IP-based route limiting when D1 is not configured. The live binding is configured for 20 calls per 60 seconds per key and Cloudflare location; this limit is approximate, not a strict global quota.
- Includes migrations `0001_api_rate_limits.sql` and `0002_user_daily_quotas.sql` for the D1 path.
- Supports optional JWT verification when `AUTH_REQUIRED=true`, requiring `AUTH_ISSUER`, `AUTH_AUDIENCE` and `AUTH_JWKS_URL`. It accepts RS256 and ES256/P-256 tokens. The Supabase project's public JWKS endpoint was checked and currently publishes an ES256 key; the staging smoke test confirms the key can be imported by Web Crypto.
- Includes a scheduled cleanup handler for D1 tables; it safely does nothing when D1 is not configured.
- Restricts browser origins to the canonical production URL and the stable `press-launch-prep.nexoras-afi.pages.dev` branch alias.
- Uses `Content-Type, Authorization` in CORS preflight.

The repository does not currently include a checked-in Wrangler deployment configuration for this Worker, so the intended D1 database ID, binding, cron trigger and environment-variable configuration are not declared as deployable infrastructure in this folder.

## Reconciliation decision

Do not upload the repository Worker source over the live Worker as a single-step replacement.

The live `API_LIMITER` binding is not a D1 database, but the branch source now has a tested fallback for that exact Cloudflare binding type. With `AUTH_REQUIRED` left unset or false, anonymous rate limiting can use the existing `API_LIMITER` without D1. If authenticated per-user daily quotas are enabled, the `RATE_LIMITS` D1 binding and both migrations are still required. Enabling `AUTH_REQUIRED` before validating the real Supabase token algorithm, issuer, audience, JWKS and frontend token delivery could block chat and research requests. The current Supabase JWKS exposes ES256/P-256 and the branch verifier now supports it, but a valid signed-in request from the actual frontend has not yet been proven.

## Safe staged plan

1. Preserve the current deployed Worker version as the rollback point; do not change production during this investigation.
2. Identify and document the current Pages-to-Worker request contract and confirm which Pages origins actually need access. Keep the broad preview wildcard out of the final allowlist.
3. Use the existing Cloudflare Rate Limiting API binding for staging, with a distinct `RATE_LIMIT_PREFIX` so staging keys do not collide with production keys in the shared rate-limit namespace. Treat it as approximate per-location abuse control, not a strict global quota. If per-user daily quotas are required, create a separate staging D1 database, apply both migrations there, and test the SQL before binding it.
4. Validate the JWT contract against the actual Supabase project: issuer, audience, JWKS URL, ES256/P-256 signing algorithm, key rotation and frontend token delivery. The project JWKS currently exposes ES256; unit tests cover signed ES256 and RS256 tokens. A real signed-in request from the production frontend is still required before enabling authentication there. Do not place secrets in source control.
5. Add an explicit deployment configuration for the staging Worker using the Cloudflare CLI approach appropriate to this project (there is no existing Wrangler config here), including bindings and scheduled trigger only if D1 is used. Keep production identifiers and secrets out of committed files.
6. A separate `nexoras-ai-api-staging` Worker has now been deployed with the branch source, authentication required, the existing AI and rate-limit bindings, and a staging-only key prefix. Staging smoke tests pass for health, approved/rejected CORS origins, preflight, unauthenticated request rejection and Supabase ES256 JWKS compatibility. Unit tests pass for valid signed ES256 and RS256 tokens. A valid request signed by the actual Supabase project and sent through the actual frontend remains unverified.
7. Verify browser behavior from the production site and the stable branch preview. Do not rely only on unit tests.
8. Only after the staging tests pass, prepare a reviewed production migration with a rollback procedure and explicit approval.

## Current release gate

**Still blocked for release:** the branch source now supports the live `API_LIMITER` binding, and a separate staging Worker is deployed and passing its smoke tests. The live script and repository source remain different implementations, and the CORS allowlist change is not deployed. The Supabase JWKS uses ES256 and the branch verifier supports it, but an actual signed-in request through the real frontend and token refresh/key-rotation behavior remain unverified. Desktop/mobile browser QA has identified layout defects and is still being completed. Privacy/support/account deletion and adult review remain open. Production remains unchanged.
