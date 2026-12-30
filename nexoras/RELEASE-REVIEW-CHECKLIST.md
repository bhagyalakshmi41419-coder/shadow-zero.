# Nexoras public-release review checklist

**Purpose:** A practical sign-off record for a responsible adult reviewer before any public launch. This is an engineering checklist, not legal advice or a legal compliance certificate.

## Release boundary

- [ ] A parent/guardian or other appropriate adult has reviewed the public website and proposed announcement.
- [ ] An adult reviewer has checked the privacy notice, terms, support contact and account-deletion process.
- [ ] Public descriptions distinguish working features from prototypes and planned products.
- [ ] No claim suggests Nexoras is an incorporated company, a production cloud provider, or a fully staffed service unless independently verified.
- [ ] No public collection of new accounts, student records or user submissions begins before the privacy and deletion controls are operational.

## Privacy, support and deletion

- [ ] A dedicated support/privacy contact is configured, monitored and controlled by an appropriate adult.
- [ ] Provider data processing, logging, retention and subprocessors are checked against current provider settings and terms.
- [ ] A tested account-deletion route removes the user's authentication account and related personal records, with documented exceptions and retention periods.
- [ ] A tested request process exists for browser-local data, experiment records, and other user content.
- [ ] The privacy notice accurately describes each data flow, storage location, retention period, provider and contact route.
- [ ] The notice and terms receive appropriate adult/legal review before public accounts or submissions are enabled.

## Security and service operation

- [ ] Staging Worker tests pass, including a successful authenticated request using the project's real supported signing algorithm.
- [ ] CORS, rate limits, quotas, request-size limits and failure behavior are tested.
- [ ] Production Worker changes are staged, reviewed and deployed with a rollback plan.
- [ ] Desktop/mobile browser checks, keyboard navigation, accessible names and key user journeys pass.
- [ ] Monitoring and an incident-response contact/process are configured.
- [ ] No secrets, private contact details or unnecessary personal information are present in public files or logs.

## Final release decision

- [ ] Adult reviewer confirms the project is appropriate to announce publicly.
- [ ] All release-blocking issues are closed and the PR checks pass on the exact merge commit.
- [ ] Production Pages and Worker deployments are verified after release.
- [ ] The announcement links to the accurate privacy notice and describes the release as a preview/beta if any material limitations remain.

**Reviewer name/role:** ______________________________

**Review date:** __________________

**Decision:** [ ] Approved for public preview  [ ] Not approved — changes required

**Conditions / notes:**  
____________________________________________________  
____________________________________________________
