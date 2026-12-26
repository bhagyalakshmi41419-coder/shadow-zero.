# NexGPT 2.0

NexGPT is an independently branded AI workspace built as a responsive website and installable PWA.

## Current capabilities
- Chat interface with local browser chat history
- Cloudflare Workers AI fallback model
- Optional OpenAI Responses API integration when an account owner configures a server-side secret
- Web search fallback using public RSS/search providers
- Image generation endpoint using Cloudflare Workers AI FLUX.1 schnell
- Study, coding, research, translation, math, creative writing, presentation, document, diagram and video-storyboard modes
- PDF text extraction (up to 35 pages / 22,000 characters), plus TXT, MD and CSV attachments
- Read-aloud, voice input, Mermaid diagram preview, document export and PowerPoint export
- PWA install support

## Important limits
- OpenAI API key is not currently configured. The active chat engine is Cloudflare Workers AI.
- OpenAI API billing is separate from a ChatGPT subscription. A project owner must configure any API key as a Worker secret; never put it in browser code or GitHub.
- Web search uses public search/RSS providers and may fail or return incomplete results.
- PDF extraction reads embedded text; scanned-image OCR is not implemented.
- Video mode creates a storyboard, not a rendered video.
- Chat history is stored in the current browser only. Cross-device accounts and cloud sync are not implemented.
- Usage is subject to provider limits and may incur costs. Unlimited usage is not promised.
- This project is not a copy of GPT-6 or its private model weights, infrastructure or training.

## Deploy
The frontend is hosted separately from the API Worker. Update the static site from this repository and deploy the Worker source through Cloudflare. Test chat, search, image generation and PWA installation after each deployment.
