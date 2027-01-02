# Nexoras Full Product Completion Plan

Status: BUILD REQUIRED — this is an engineering plan, not a claim that products are complete.
Target: Turn each existing prototype into a genuinely usable, tested product before public launch.

## Release principles
- Do not label a feature production-ready until its live integration and failure paths have been tested.
- No fabricated metrics, sample data presented as live data, or fake service status.
- Keep secrets server-side. Validate authorization on every server-side resource operation.
- Use least-privilege access, rate limits, audit logs for sensitive actions, backups, and documented recovery.
- Prefer accessible, responsive, lightweight interfaces and clear error/loading/empty states.
- Keep the existing public production deployment unchanged while work is developed on this branch.

## Shared platform foundation (blocks product completion)
- [ ] Inventory all runtime services, bindings, environment variables, routes, and data stores.
- [ ] Verify staging database migrations and identity provider configuration; never infer success from mocked tests.
- [ ] Implement and test authentication/session validation, ownership checks, role boundaries, rate limits, and abuse controls.
- [ ] Add request IDs, structured server logs, safe error responses, health/readiness checks, and operational alerts.
- [ ] Define data retention, export, deletion, backup, restore, and incident response procedures.
- [ ] Add integration tests against staging services and browser-level tests for critical flows.
- [ ] Document secrets and deployment setup without committing secret values.

## NexCloud — real cloud workspace
- [ ] Replace all hard-coded/sample resource metrics with live provider/API data or explicitly label unavailable integrations.
- [ ] Implement project/workspace CRUD backed by persistent storage and strict per-user ownership.
- [ ] Implement secure provider connection flow; encrypt tokens server-side and support disconnect/revocation.
- [ ] Add deployment/project activity history, status refresh, error details, and safe retry controls.
- [ ] Implement passkey-first sign-in only after production-ready WebAuthn relying-party configuration and recovery flows are tested; email linking remains optional.
- [ ] Test empty, unauthorized, expired-session, provider-outage, and rate-limited states.

## NexOS — usable web workspace
- [ ] Define a bounded v1 scope: launcher, app navigation, user settings, saved workspace state, and responsive layout.
- [ ] Persist preferences/workspace state per authenticated user; provide guest mode with clear local-only behavior.
- [ ] Make every launcher tile lead to a working feature; remove dead controls.
- [ ] Add keyboard navigation, focus states, reduced-motion support, and mobile interaction tests.
- [ ] Do not describe it as a computer operating system; it is a web workspace.

## NexDev Studio — working browser IDE
- [ ] Implement project create/open/rename/delete and persistent file storage.
- [ ] Add HTML/CSS/JS editor tabs, preview refresh, console/error reporting, and export/import.
- [ ] Run previews in an isolated sandboxed iframe with a restrictive CSP; never execute untrusted project code on the main app origin.
- [ ] Add autosave, version history, storage limits, and clear unsaved-change handling.
- [ ] Test malformed code, storage failures, mobile layout, and isolation boundaries.

## NexLabs — experiment registry
- [ ] Verify Supabase schema, row-level security, auth policies, and server-side authorization.
- [ ] Implement real experiment CRUD, tags, status, notes, attachments (if enabled), search, filters, and ownership.
- [ ] Replace demo analytics with queries over actual records; show honest empty states.
- [ ] Add export and account/data deletion flows with retention rules.
- [ ] Test cross-user isolation and every RLS policy with multiple test accounts.

## NexSearch — source-aware research
- [ ] Add a documented source adapter architecture; only display sources actually queried.
- [ ] Add reliable web search provider integration only when credentials and terms are configured; otherwise clearly label the limited source set.
- [ ] Show source title, publisher, date where available, link, retrieval time, and which claims each source supports.
- [ ] Add query validation, timeouts, deduplication, safe rendering, and provider-failure fallback.
- [ ] Test empty results, stale sources, malformed provider responses, and citation integrity.

## NexGPT — AI workspace
- [ ] Verify live AI binding/model availability and actual end-to-end responses in staging.
- [ ] Implement bounded retries, timeout handling, user-visible quota status, and provider/model fallback only where configured.
- [ ] Keep daily quotas atomic and enforced server-side; test concurrent requests and reset boundaries.
- [ ] Verify prompt/input limits, output handling, abuse controls, and no secret leakage.
- [ ] Test study, coding, research, and general modes with source/uncertainty checks.

## Website, privacy, and launch
- [ ] Ensure homepage capability statements match working features.
- [ ] Publish accurate privacy/terms/contact details only after the real data flows and responsible contact are established.
- [ ] Implement and test account deletion/data requests wherever accounts exist.
- [ ] Verify headers/CSP per application; avoid broad permissions and unsafe script allowances where feasible.
- [ ] Run desktop/mobile/accessibility/performance and end-to-end regression tests.
- [ ] Obtain appropriate adult review of legal, privacy, security, and public-launch obligations.
- [ ] Prepare launch announcement only after all release gates pass.

## Completion evidence required per product
For each product attach: deployed staging URL, tested user flows, integration test results, security checks, known limitations, and a rollback plan. A committed UI or passing mocked unit test alone is not completion.


## Progress update — NexLabs data controls
- Added an explicit, confirmation-gated "Delete my experiment data" action on the development branch.
- For signed-in users, it waits for pending sync and deletes only rows matching the authenticated user's ID through the existing Supabase REST API. The database's existing RLS ownership policies remain the enforcement boundary.
- It clears the local browser registry only after cloud deletion succeeds; if cloud deletion fails, the local copy is preserved.
- The action does not delete the Supabase login account. The UI states this distinction.
- Verified in source: delete control, owner-filtered cloud request, local clear routine, and confirmation guard are present.
- Supabase project checks: NexLabs table has RLS enabled; SELECT/INSERT/UPDATE/DELETE policies restrict access to `auth.uid() = user_id`; Supabase issue checks returned no warning findings.
- Still required: browser-level testing with an authorized test account, cross-user isolation test, sign-in/session expiry test, and confirmation that deployed Pages serves this branch after an intentional release. No production deployment was made.


## Progress update — NexCloud local workspace v1
- Replaced the misleading sample-metrics dashboard with a functional local project workspace.
- Implemented project create/edit/delete, project status/type, environment labels, optional project URL, notes, recent-project view, local activity history, JSON export/import, and confirmation-gated local data clearing.
- Project and activity records persist in browser IndexedDB. User-provided strings are escaped before rendering; external project links are restricted to HTTP(S) and opened with `noopener noreferrer`.
- The interface explicitly states that this release does not connect to cloud providers, provision infrastructure, deploy code, or represent real usage/billing. It does not ask users to store credentials or API keys.
- This is a usable local workspace milestone, not completion of the planned provider-backed NexCloud cloud control plane.
- Still required: browser testing across supported browsers/devices, IndexedDB failure and import edge-case tests, accessibility review, secure server-side identity/provider connection design, encrypted provider-token storage, real provider APIs, and end-to-end staging tests. No production deployment was made.
