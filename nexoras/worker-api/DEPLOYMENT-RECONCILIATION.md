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
- Supports optional JWT verification when `AUTH_REQUIRED=true`, requiring `AUTH_ISSUER`, `AUTH_AUDIENCE` and `AUTH_JWKS_URL`. The implementation currently accepts RS256 tokens only; the actual Supabase project's signing-key algorithm has not been verified.
- Includes a scheduled cleanup handler for D1 tables; it safely does nothing when D1 is not configured.
- Restricts browser origins to the canonical production URL and the stable `press-launch-prep.nexoras-afi.pages.dev` branch alias.
- Uses `Content-Type, Authorization` in CORS preflight.

The repository does not currently include a checked-in Wrangler deployment configuration for this Worker, so the intended D1 database ID, binding, cron trigger and environment-variable configuration are not declared as deployable infrastructure in this folder.

## Reconciliation decision

Do not upload the repository Worker source over the live Worker as a single-step replacement.

The live `API_LIMITER` binding is not a D1 database, but the branch source now has a tested fallback for that exact Cloudflare binding type. With `AUTH_REQUIRED` left unset or false, anonymous rate limiting can use the existing `API_LIMITER` without D1. If authenticated per-user daily quotas are enabled, the `RATE_LIMITS` D1 binding and both migrations are still required. Enabling `AUTH_REQUIRED` before validating the real Supabase token algorithm, issuer, audience, JWKS and frontend token delivery could block chat and research requests; the code currently accepts RS256 only, so the project's signing-key configuration must be checked first.

## Safe staged plan

1. Preserve the current deployed Worker version as the rollback point; do not change production during this investigation.
2. Identify and document the current Pages-to-Worker request contract and confirm which Pages origins actually need access. Keep the broad preview wildcard out of the final allowlist.
3. Use the existing Cloudflare Rate Limiting API binding for the initial anonymous staging path, with a separate staging namespace so staging traffic does not share production counters. Treat it as approximate per-location abuse control, not a strict global quota. If per-user daily quotas are required, create a separate staging D1 database, apply both migrations there, and test the SQL before binding it.
4. Validate the JWT contract against the actual Supabase project: issuer, audience, JWKS URL, signing algorithm, key rotation and frontend token delivery. The branch verifier currently accepts RS256 only; confirm the project's configured signing keys support that algorithm before enabling authentication. Keep authentication optional/off until end-to-end tests pass; do not place secrets in source control.
5. Add an explicit deployment configuration for the staging Worker using the Cloudflare CLI approach appropriate to this project (there is no existing Wrangler config here), including bindings and scheduled trigger only if D1 is used. Keep production identifiers and secrets out of committed files.
6. Deploy to a separate staging Worker name, not `nexoras-ai-api`. Run automated tests for approved/rejected CORS origins, preflight, anonymous requests, authenticated requests, malformed/oversized bodies, rate limiting, quotas, research and scheduled cleanup.
7. Verify browser behavior from the production site and the stable branch preview. Do not rely only on unit tests.
8. Only after the staging tests pass, prepare a reviewed production migration with a rollback procedure and explicit approval.

## Current release gate

**Still blocked for release:** the branch source now supports the live `API_LIMITER` binding for anonymous requests, but the live script and repository source remain different implementations. The CORS allowlist change is not deployed; authentication algorithm/issuer/audience/JWKS and frontend token delivery are unverified; staging and browser tests are outstanding. Production remains unchanged.
