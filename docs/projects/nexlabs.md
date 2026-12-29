# NexLabs 0.1 — Product Specification

**Status:** Planned concept  
**Product type:** Research and experiment registry  
**Primary outcome:** Give Nexoras experiments a repeatable record from question to evidence to decision.

## Core screens
Research dashboard, experiment registry, notes and references, evaluation report, prototype gallery and documentation.

## Experiment record
- Title and owner
- Problem statement and hypothesis
- Background sources
- Method and test conditions
- Expected outcome
- Observations and evidence
- Limitations and risks
- Decision: continue, revise, pause or stop

## MVP features
- Create and browse experiment records.
- Tag projects and research areas.
- Add references and prototype links.
- Record evaluation criteria and outcomes.
- Export a readable report.
- Maintain a decision log.

## Architecture direction
- Start as a lightweight documentation application.
- Store metadata and references.
- Keep credentials and sensitive user data out of notes and source control.
- Use version history and backups if records become important.
- Separate hypotheses from observed results.

## Acceptance criteria
- Each experiment has a hypothesis and evaluation criteria.
- Evidence links are traceable.
- Conclusions include limitations.
- A project decision is recorded.
- Reports can be exported.

## Out of scope
- Claiming a formal research laboratory or staffed team.
- Presenting unvalidated prototypes as scientific breakthroughs.
- Collecting sensitive participant data without a reviewed process.

## Release gates
Record template → prototype → sample experiments → export and review workflow.
