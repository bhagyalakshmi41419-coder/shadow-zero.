# NexGPT 2.0 — Product Specification

**Status:** Existing flagship; upgrade proposed  
**Product type:** AI workspace  
**Primary outcome:** Help people learn, research, code and create in one clear, reliable workspace.

## Product principles
- Be useful before being impressive.
- Clearly distinguish generated explanations from verified sources.
- Explain limitations and failures honestly.
- Protect user data and minimize collection.
- Design mobile-first and support accessible interaction.

## Primary users and jobs
- Learners: understand concepts and practise step by step.
- Researchers: explore a topic and follow source links.
- Developers: explain, draft and debug code.
- General users: plan, write, analyse and brainstorm.

## Information architecture
1. Home / workspace
2. Conversation view
3. Mode selector: General, Study, Research, Coding, Creative, Analysis
4. History and saved projects
5. Document workspace
6. Settings, privacy and feedback

## MVP upgrade scope
- Stable chat lifecycle: idle, sending, streaming or loading, success, retryable error.
- Mode-aware prompts and clearly visible active mode.
- Conversation history with rename, delete and export.
- Optional account sync only after authentication and data retention rules are designed.
- Document upload with strict size/type limits, isolated parsing and clear deletion controls.
- Clear citations and source links for research responses.
- Mobile keyboard, screen-reader and reduced-motion support.

## Key user flow
Open workspace → choose mode → ask question → receive answer → inspect sources or output → save/export → manage history.

## Architecture direction
- Frontend: existing NexGPT web application; keep UI/API boundaries explicit.
- AI gateway: server-side API; provider credentials never in browser code.
- Model provider: current configured provider may remain while quality/cost are evaluated.
- Persistence: define conversation schema and retention before enabling cloud history.
- File handling: validate MIME type and size server-side; parse in isolated services; do not execute uploaded files.
- Observability: request IDs, latency, provider errors and abuse signals without logging sensitive prompt contents by default.

## Data model proposal
User, Conversation, Message, AttachmentMetadata, UserPreference, Feedback. Store only fields required for the feature. Define deletion and export behavior before launch.

## Security and privacy requirements
- Authentication and authorization on every private resource.
- Rate limits by account and IP, plus provider budget ceilings.
- Server-side secret storage and rotation.
- Input/output size limits and safe error messages.
- CSRF/session protections appropriate to chosen auth design.
- Explicit retention policy, account deletion and file deletion.
- Never claim persistent memory unless it is actually implemented.

## Acceptance criteria
- A user can start, continue, rename, export and delete a conversation.
- Network failures show a retry path without duplicating messages.
- Mode selection is preserved and visible.
- Research citations resolve to the sources used.
- Upload rejects unsupported or oversized files safely.
- Private conversations cannot be read by another account.
- Core workflows pass mobile and keyboard tests.

## Out of scope for 2.0
- Training a foundation model.
- Unlimited free usage.
- Guaranteed factual correctness.
- Autonomous access to private third-party accounts.
- Production-grade enterprise compliance claims.

## Release gates
Functional tests → security review → privacy copy and retention check → accessibility pass → cost/load test → limited beta → public release.
