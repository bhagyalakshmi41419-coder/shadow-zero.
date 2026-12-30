# Nexoras Advanced Platform Upgrade

Status: engineering roadmap — not a claim that every capability is already implemented.
Last updated: 2026-12-30

## Implementation progress

### 2026-12-30 — shared foundation started
### 2026-12-30 — staging rate protection
### 2026-12-30 — authenticated daily quotas
- Added migration `worker-api/migrations/0002_user_daily_quotas.sql` for a separate daily quota table; existing tables are untouched. Migration is committed, not yet applied to staging.
- Verified identities receive an atomic daily request counter keyed by a SHA-256 digest of issuer and subject. Default limit is 100 requests per UTC day; `USER_DAILY_LIMIT` can set an integer from 1 to 100000. The existing per-IP limit still applies.
- Quota storage failures return 503; exhausted quotas return 429 with Retry-After. Scheduled cleanup removes quota records older than 30 days.
- Quotas apply only when authentication is enabled and a token is verified. Anonymous traffic remains IP-limited only. Apply the migration before enabling this version in staging; production remains unchanged.
- GitHub Actions run 52657932126 passed 15/15 tests, including per-user isolation and fail-closed storage handling. Live D1 and identity-provider integration testing remain pending.

### 2026-12-30 — authentication gate implementation
- Added an optional OIDC-compatible RS256 bearer-token verifier to the tracked AI Worker. It validates signature against an HTTPS JWKS endpoint and checks issuer, audience, subject, expiry and not-before claims.
- Added a configurable authentication gate for chat and research routes; when enabled, missing or invalid tokens are rejected before rate-limit or model work.
- Updated CORS preflight to allow the Authorization header and added tests for missing tokens, valid signed tokens and invalid audience.
- GitHub Actions run 52601157448 passed all 13 Worker tests with 0 failures after correcting the JWT test helper. This is an integration-ready verifier, not a connected login product. It remains disabled unless explicitly configured; no identity provider has been selected or connected, and production has not been changed. JWKS key caching, account lifecycle, per-user quotas and user-data ownership still need implementation and verification.

### 2026-12-30 — bounded request streaming
- Replaced whole-body buffering in the AI Worker with a streaming reader that stops and cancels the request as soon as the 100 KB limit is crossed. This reduces memory pressure from oversized request bodies rather than checking size only after buffering them.
- Added an automated test proving that an oversized streamed body is cancelled immediately after the limit is crossed.
- GitHub Actions run 52600660344 passed: JavaScript syntax validation and all 10 Worker tests passed, with 0 failures.
- This verifies Worker logic under Node's test runtime; it is not yet a live Cloudflare staging integration test. Production remains unchanged.

- Added a scheduled cleanup handler that deletes rate-limit fingerprint rows older than two minutes; a Cloudflare cron trigger runs it every 15 minutes. This limits retention of pseudonymous client identifiers instead of leaving them indefinitely.
- Redeployed the updated Worker to staging with the cleanup handler and verified the deployed schedule and bindings through Cloudflare. The staging public hostname remains disabled.
- Expanded CI coverage to 9 tests; the latest GitHub Actions run passed all 9 with 0 failures. The cleanup test verifies the scheduled deletion query is present.
- Added a Node.js 22 automated test suite and wired it into GitHub Actions. The latest verified run completed successfully: 8 tests passed, 0 failed. Coverage includes health response, CORS origin rejection, malformed JSON, oversized bodies with misleading Content-Length, valid chat response, chat and research throttling, and fail-closed behaviour when D1 is unavailable.
- The tests use mocked AI and D1 bindings; they verify Worker logic but do not yet prove live staging-to-AI or live D1 runtime behaviour.
- Added a separate `api_rate_limits` table and index to the existing `nexgpt-memory` D1 database. The existing `memories` and `usage_daily` tables were left intact.
- Added a D1-backed fixed-window per-IP limiter to the tracked Worker source: 12 chat requests/minute and 5 research requests/minute per IP. IP addresses are SHA-256 fingerprinted before storage; raw addresses are not written to D1.
- Bound the D1 database to `nexoras-ai-api-staging` as `RATE_LIMITS` and uploaded a new staging version. Cloudflare's architecture read confirms the deployed D1 and AI bindings.
- The staging `workers.dev` hostname remains disabled. This protects the endpoint while automated and controlled runtime tests are prepared.
- This is a first abuse-control layer, not user authentication or a complete production security system. Per-IP limits can be bypassed by distributed clients and do not replace identity-based quotas.
- The production Worker remains unchanged. The staging code still needs runtime verification, including successful chat, research, throttling, malformed-body handling, and failure behaviour, before any production rollout.

- Retrieved the currently deployed Nexoras AI Worker source and added a tracked copy at `nexoras/worker-api/index.js`.
- Hardened request parsing in the tracked source: the 100 KB request-body cap is now enforced on the actual body bytes, including requests without a reliable `Content-Length` header.
- Added a GitHub Actions workflow at `.github/workflows/nexoras-worker-check.yml` to run Node.js syntax validation on Worker changes.
- Created a separate `nexoras-ai-api-staging` Worker with the AI binding. Its public `workers.dev` hostname remains disabled, so it is not exposed as an open AI endpoint.
- Production `nexoras-ai-api` has not been changed by this first hardening step.
- A D1 database named `nexgpt-memory` already exists and contains `memories` and `usage_daily` tables, but it is not currently bound to `nexoras-ai-api`. It must be reviewed and connected deliberately; do not overwrite or repurpose existing user data.
- Authentication, per-user authorization, robust rate limiting, and end-to-end staging tests remain open. The new body-size check is tracked and staged, not yet released to production.

## Upgrade principles
- Replace prototype behavior with tested, observable services before changing public status labels.
- Keep a clear distinction between live services, local-only features, simulations and planned capabilities.
- Never show sample metrics as real usage, deployments, customers, revenue or research findings.
- Use least-privilege access, server-side authorization, input validation, rate limits, audit events and privacy-by-design.
- Ship in small releases with tests, rollback paths and verified Cloudflare deployment status.

## Shared platform foundation (Phase 1)
1. Define separate development, staging and production environments.
2. Establish a versioned API contract, consistent error format, request IDs and health/readiness checks.
3. Add server-side authentication and authorization before enabling personal or shared cloud data.
4. Add abuse controls: per-user and per-IP rate limits, request/body limits, quotas and cost monitoring.
5. Add structured logs, error monitoring, uptime checks, dependency inventory and security headers.
6. Add automated checks for JavaScript syntax, accessibility basics, API contract behavior and key user flows.
7. Add privacy notices, data export/deletion flows and retention rules before collecting user data.

## Product workstreams

### NexGPT
- Keep the existing Workers AI chat integration.
- Add authentication, per-user quotas, safe conversation persistence with user controls, streaming responses, retry handling and clear model/provider disclosure.
- Add abuse monitoring and cost safeguards before public scale.
- Test prompt handling, failure modes, latency and data isolation.

### NexSearch
- Replace the limited Wikipedia/Crossref-only retrieval path with a licensed/approved web search provider and a documented source pipeline.
- Add source deduplication, freshness metadata, robust citations, retrieval limits and provider outage handling.
- Keep scholarly discovery as a distinct source category.
- Do not claim comprehensive web coverage until provider coverage and quality are measured.

### NexDev Studio
- Retain sandboxed previews; never grant preview code same-origin access to the parent application.
- Add server-side project persistence only after authentication and ownership checks.
- Introduce isolated build/preview workers with strict CPU, memory, time and network limits.
- Add version history, import/export validation, diagnostics and automated tests.
- A simulated terminal must not be described as a real shell.

### NexCloud
- Replace sample dashboards with authenticated, read-only integrations first.
- Add real deployments only through narrowly scoped provider credentials, explicit confirmation, quotas, audit logs and rollback.
- Add billing estimates only when backed by provider data; clearly identify estimates.
- Never expose provider secrets to the browser.

### NexOS
- Advance as a browser workspace/PWA with app launcher, window management, keyboard navigation, saved layouts and accessible responsive behavior.
- Add account sync only after identity and data isolation are ready.
- Describe it as a web workspace, not a native operating system or hardware manager.

### NexLabs
- Move from browser-local storage to authenticated database records with per-user ownership, server validation, audit history and export/deletion.
- Preserve JSON backup/restore and CSV export with schema versioning and safe migrations.
- Add collaborative workspaces only after role-based access controls and audit trails are tested.

## Release gates
A product can be labelled Advanced only when:
- Its advertised core features work end-to-end in the deployed environment.
- Authentication and authorization are tested where user data exists.
- Security, privacy, accessibility and failure-mode checks pass.
- Monitoring and rollback are available.
- Documentation accurately describes limits and dependencies.
- The exact production deployment has been verified successful.

## Dependencies and limits
- Real search coverage requires a suitable search provider and its terms/credentials.
- Cloud provisioning requires scoped provider permissions and cost controls.
- Durable user data requires a database, authentication and migration plan.
- Production readiness requires ongoing testing, monitoring and maintenance; a code commit alone is not proof.
