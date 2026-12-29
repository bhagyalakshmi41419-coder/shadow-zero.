# NexDev 4.0 — Product Specification

**Status:** Browser IDE prototype 3.0  
**Product type:** Web development workspace  
**Primary outcome:** Make small web projects easy to create, preview and export safely.

## Product principles
- Safe preview isolation is mandatory.
- Local-first project handling is transparent.
- Never call a simulated terminal a real shell.
- Preserve user code and provide recovery paths.
- Keep the editor usable on smaller screens.

## Core screens
Dashboard, project editor, file explorer, preview, safe command panel, import/export and settings.

## MVP upgrade scope
- Improve editor navigation, find/replace and syntax feedback.
- Multi-file project editing with explicit supported file types.
- Project import/export with validation and clear overwrite warnings.
- Local backup and recovery workflow.
- Preview console/error panel with sandbox boundary maintained.
- Project templates and starter examples.
- Optional cloud sync only after authentication, authorization and storage limits are implemented.

## User flow
Create/import project → edit files → run isolated preview → inspect errors → save locally → export project archive.

## Architecture direction
- Frontend: browser application.
- Editor: modular code editor component.
- Preview: sandboxed iframe with restrictive CSP and no same-origin privilege.
- Storage: browser-local database for prototype; optional remote storage later.
- Execution: browser preview only for supported front-end code. Any server-side execution requires a separate isolated execution service with quotas and teardown.

## Security requirements
- Never evaluate untrusted code in the parent application context.
- Keep preview origin and permissions isolated.
- No unrestricted OS shell.
- Apply file size/count limits on import.
- Sanitize filenames and reject path traversal in archives.
- Do not place API keys or secrets in sample projects.

## Acceptance criteria
- Project create, rename, duplicate and delete work reliably.
- Import rejects malformed archives and unsafe paths.
- Export reopens as an equivalent project.
- Preview cannot access parent app storage or DOM.
- Autosave failures are visible and recoverable.
- Keyboard navigation and mobile workflows are tested.

## Out of scope
- Full desktop IDE parity.
- Running arbitrary backend processes on the user's machine.
- Multi-user collaboration until sync and permissions are ready.

## Release gates
Isolation tests → data recovery tests → import/export tests → performance review → accessibility review → beta.
