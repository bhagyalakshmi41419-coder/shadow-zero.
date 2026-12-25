# SHADOW ZERO

**Founder & Project Owner:** Himakarthik Saladagu

A browser-based 3D open-world multiplayer prototype built with Three.js, Vite, Express and WebSockets.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. To test multiplayer locally, open the same address in two browser tabs. The Vite development server forwards `/ws` WebSocket traffic to the game server on port 3000.

## Production build

```bash
npm run build
npm start
```

Then open `http://localhost:3000`.

## Deploy online with Render

This project includes `render.yaml` for Render's Node web-service deployment.

1. Extract this ZIP on your computer.
2. Create a new GitHub repository named `shadow-zero`.
3. Upload the extracted project files and folders to that repository (keep `render.yaml` at the repository root).
4. In Render, choose **New → Blueprint** and connect the GitHub repository.
5. Review the service settings and deploy.
6. When deployment finishes, open the Render URL. Test with two separate browsers/devices.

The service uses the `PORT` environment variable supplied by the host and exposes `/health` as a health check. Choose a host that supports persistent Node.js processes and WebSocket connections. Free hosting availability, sleep behaviour and limits can change.

## Controls

- WASD / arrow keys: move
- Shift: sprint
- Space: jump
- Drag mouse: rotate camera
- Mobile: virtual joystick, jump button, drag to look

## Multiplayer prototype

The included WebSocket server synchronizes player positions between connected browsers. It is a prototype, not a production-grade authoritative game server. Before a public launch, add authentication, server-side movement validation, rate limits, persistent player data, moderation, monitoring and scalable hosting.

## Current prototype scope

Includes a procedural low-poly environment, placeholder player model, camera follow/orbit, touch controls, a signal-tower objective, settings, online player synchronization and a responsive menu/HUD.

Not yet included: production-quality character models/animations, voice chat, persistent accounts, inventory, vehicles, combat, anti-cheat, or a large handcrafted world.
