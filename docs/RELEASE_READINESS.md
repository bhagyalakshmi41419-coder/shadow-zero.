# Nexoras release readiness

Last reviewed: 30 December 2026  
Status: **Pre-release testing — not approved for public launch**

## Verified improvements

- [x] Twelve primary HTML pages have canonical URLs, Open Graph metadata, and Twitter summary metadata.
- [x] Added a shared SVG favicon.
- [x] Added a custom, accessible 404 page.
- [x] Added a public-facing operational data and privacy overview, linked from the homepage, NexSearch, and NexLabs.
- [x] Expanded Cloudflare Pages baseline response headers across the site: MIME sniffing protection, referrer policy, frame protection, and a restrictive permissions policy.
- [x] Preserved the existing NexLabs Content Security Policy rather than applying it globally, because other pages call the Nexoras AI Worker and use browser APIs.
- [x] Nexoras AI Worker version 8 is deployed to 100% of traffic. The version includes source relevance filtering, a larger Crossref retrieval set, evidence-grounded answer instructions, and a clear no-relevant-results response.
- [x] Supabase RLS is enabled on the four inspected public tables. NexLabs experiment policies restrict reads, inserts, updates, and deletes to the authenticated owner (`auth.uid() = user_id`). The four Supabase RLS performance warnings were fixed with migration `20261230024707_optimize_auth_rls_initplan_policies`; a fresh all-category advisor check returned no findings.
- [x] Static JavaScript syntax checks passed for all 12 primary HTML pages; the audited internal page/file links resolve to known project assets.
- [x] Latest previously inspected Cloudflare Pages production deployment completed successfully. The final grouped commit still requires its own deployment verification.

## Required before public beta

- [ ] Verify that Cloudflare Pages has deployed the newest GitHub commits and that the response headers are present on the production host.
- [ ] Run real browser tests on desktop and mobile for navigation, AI chat modes, NexSearch, voice narration, Academy progress, print/PDF flows, NexLabs account flows, and all forms.
- [ ] Re-run live AI quality tests across ordinary chat, research, education, and source relevance. A generated response alone is not proof of answer accuracy.
- [ ] Complete and legally review the current data/privacy overview and terms after confirming provider retention/logging terms and the data deletion process.
- [x] Paused new NexLabs cloud account creation pending privacy and deletion readiness; existing sign-in and local browser mode remain available.
- [ ] NexLabs session tokens are stored in browser local storage and experiment records are stored in Supabase. Confirm account deletion, support handling, age-appropriate consent, and the privacy notice before inviting public users.
- [ ] Add a verified support/privacy contact. The homepage contact form currently prepares an email draft but does not deliver a message to a configured Nexoras support address.
- [ ] Decide and configure a custom domain if one is available. Cloudflare currently lists only the `nexoras-afi.pages.dev` hostname.
- [ ] Review operational limits, AI usage costs, monitoring, and incident response before inviting a large audience.
- [ ] Have a responsible adult and qualified legal reviewer review public-facing privacy/terms material before public launch.

## Release communication

- [ ] Keep the press release as a draft until the launch blockers above are closed.
- [ ] Describe the project as an early-stage educational initiative; do not claim accreditation, partnerships, endorsements, validated learning outcomes, or global adoption without evidence.
- [ ] Publish a beta notice only after the live browser tests and privacy/contact requirements are satisfied.

## Notes

A successful Pages deployment proves that Cloudflare served the uploaded build; it does not prove that every user flow works. A successful AI response proves connectivity and inference, not factual accuracy. Preview and production behavior must be checked separately.