# NexCloud 0.1 — Product Specification

**Status:** Planned concept  
**Product type:** Developer cloud control plane prototype  
**Primary outcome:** Explore a simple dashboard for managing a small number of hosted projects.

## First use case
A user views a project, sees deployment status, checks usage and follows a documented deployment workflow using a managed hosting provider.

## Prototype screens
Overview, projects, deployments, storage overview, usage, access and settings.

## Prototype features
- Sample-data dashboard clearly labelled as a demonstration.
- Project inventory and deployment timeline.
- Resource usage and budget-warning mockups.
- Architecture and deployment workflow documentation.
- Provider comparison and cost estimation.

## Architecture direction
- Start with a static dashboard and sample data.
- If moving beyond demo, use managed infrastructure rather than operating physical data centers.
- Separate control plane from workloads.
- Use short-lived scoped credentials, least privilege and audit logs.
- Define quotas, backups, deletion and incident response before customer data is accepted.

## Security and cost controls
- MFA for privileged accounts.
- Role-based access and audit trail.
- Resource quotas and hard budget ceilings.
- Secret storage and rotation.
- Backup/restore tests.
- Clear billing and deletion semantics.

## Acceptance criteria for 0.1
- Dashboard clearly distinguishes sample data from live resources.
- Navigation between prototype sections works.
- Deployment lifecycle is documented.
- Cost and threat assumptions are recorded.
- No real workloads or customer secrets are accepted by the demo.

## Out of scope
- Competing with major cloud platforms.
- Production hosting or paid customer workloads.
- Claiming availability, durability or compliance guarantees.

## Release gates
Use-case validation → provider and cost study → security design → limited technical proof of concept.
