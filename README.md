# NexGPT 3.1

NexGPT is an independently branded AI workspace built as a responsive website and installable PWA.

## Current capabilities
- Cloudflare Workers AI chat fallback; optional OpenAI Responses API integration when an account owner configures a server-side secret
- Web search fallback using public RSS/search providers
- Image generation using Cloudflare Workers AI FLUX.1 schnell
- Device-scoped cloud chat backup in Cloudflare D1, plus local browser history
- Scanned-PDF OCR in the browser using PDF.js and Tesseract.js (English OCR; up to 15 OCR pages per PDF, 35 pages total)
- Text PDF extraction, TXT, MD and CSV attachments
- Study, coding, research, translation, math, creative writing, presentation, document, diagram and video-storyboard modes
- Prepared real text-to-video endpoint and UI using Cloudflare's FLUX 3 Video model; generation is disabled until the account owner explicitly enables the paid provider
- Read-aloud, voice input, Mermaid diagram preview, document export and PowerPoint export
- PWA install support

## Public beta
- Guest access; no account is currently required.
- Privacy notice: `/privacy.html`; terms: `/terms.html`; feedback and bug reports: `/feedback.html`.
- Clearing chat history in the current interface clears browser history; it does not guarantee deletion of the cloud backup.
- NexGPT is not independently security-audited. Avoid entering sensitive or confidential information.

## Usage controls
- 80 chat requests, 10 image-generation requests and 2 video-generation requests per device ID per UTC day. These are app-level controls, not provider-wide billing guarantees.
- Provider limits and costs still apply. Unlimited usage is not promised.

## Important limitations
- OpenAI API key is not configured. The active chat engine is Cloudflare Workers AI. OpenAI API billing is separate from a ChatGPT subscription; the account owner must configure any API key as a Worker secret, never in browser code or GitHub.
- Cloud memory currently follows a random device ID stored in that browser. It backs up history in the cloud for that browser, but is not a multi-device account/login system. Clearing browser storage can lose the device ID and prevent automatic recovery.
- OCR is English-only and browser-side; scanned PDFs may take time and results need checking.
- Real video generation is disabled by default. Cloudflare's FLUX 3 Video pricing page lists HD at $0.15 per video. The account owner must approve provider billing and explicitly enable the feature before it can run.
- Video generation returns a temporary signed video URL that expires after about two hours; download promptly if enabled.
- Web search uses public providers and may fail or return incomplete results.
- This project is not a copy of GPT-6 or its private model weights, infrastructure or training.

## Deploy
The frontend is hosted separately from the API Worker. Deploy static assets from this repository and deploy the API Worker through Cloudflare. Test chat, search, image generation, OCR and PWA installation after each deployment.
