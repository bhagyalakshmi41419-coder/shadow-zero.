# SHADOW ZERO

**Open-world browser adventure prototype**  
Founder: **Himakarthik Saladagu**

This repository is structured with `package.json` at the repository root so Render can find it without a Root Directory setting.

## Run locally
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite (usually http://localhost:5173).

The Vite development server proxies WebSocket traffic to the multiplayer server on port 3000. For multiplayer testing locally, open a second terminal and run `npm start` after building, or use the hosted Render deployment.

## Production / Render
- Root Directory: leave blank.
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Health check: `/health`

The included `render.yaml` can also configure these settings when creating a Blueprint.

## Controls
- WASD / arrow keys: move
- Shift: sprint
- Space or E: jump
- Drag mouse: rotate camera
- Mobile: on-screen joystick and jump button; drag the scene to look around

## Current prototype scope
Procedural landscape, trees, rocks, beacon objective, third-person follow camera, keyboard/mobile movement, and basic live player-position synchronization over WebSockets.

This is an early playable prototype, not a finished commercial game. It does not yet include accounts, saved progress, moderation, anti-cheat, voice chat, vehicles, missions, or production-scale multiplayer infrastructure. Three.js and Google Fonts are loaded through package/CDN services as configured.
