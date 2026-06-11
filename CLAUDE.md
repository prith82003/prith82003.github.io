# Flow Field Portfolio — Project Reference

A personal portfolio website featuring an interactive trigonometric flow field canvas as the full-screen background. Built as a React/TypeScript SPA with a Node.js/Express backend that proxies calls to Google Cloud Vertex AI.

---

## Quick Start

```bash
# From repo root
npm install    # installs workspaces: frontend + backend
npm run dev    # starts both servers concurrently
```

- Frontend: `http://localhost:5173` (Vite dev server)
- Backend: `http://127.0.0.1:5000` (Express)

Backend requires Google Cloud ADC configured:
```bash
gcloud auth application-default login
```

---

## Repository Layout

```
/
├── package.json                  # Monorepo root — npm workspaces (frontend, backend)
├── README.md
├── CLAUDE.md                     # This file
├── backend/
│   ├── package.json              # ES module, Express server
│   ├── server.js                 # Main proxy server + WebSocket handler
│   └── .env.local                # GCP credentials & server config (not committed)
└── frontend/
    ├── package.json              # React + TypeScript + Vite
    ├── index.html                # HTML entry — Tailwind CDN, Inter font, dark theme
    ├── index.tsx                 # React 18 createRoot mount
    ├── App.tsx                   # Root component: routing + lifted FlowConfig state
    ├── types.ts                  # FlowConfig TypeScript interface
    ├── vite.config.ts            # Vite config: dev proxy, path alias @
    ├── vertex-ai-proxy-interceptor.js  # Intercepts fetch/WebSocket to Vertex AI
    ├── metadata.json             # Project name/description metadata
    ├── components/
    │   ├── FlowField.tsx         # Core canvas animation — the flow field background
    │   ├── Navbar.tsx            # Fixed top navbar with animated hover pill
    │   └── ParticleBackground.tsx  # Alternate particle system (unused, kept for reference)
    └── pages/
        ├── Home.tsx              # Hero + real-time config control panel
        ├── Projects.tsx          # Project showcase grid (4 demo projects)
        ├── About.tsx             # Bio, profile image, tech stack
        └── WorkHistory.tsx       # Vertical timeline of past roles
```

---

## Technology Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| Frontend framework | React | latest |
| Language | TypeScript | latest |
| Build tool | Vite | latest, with `@vitejs/plugin-react` |
| Routing | React Router DOM | latest, HashRouter |
| Styling | Tailwind CSS | CDN (no PostCSS build step) |
| Font | Inter | Google Fonts CDN |
| Canvas rendering | HTML5 Canvas 2D API | two-canvas composite technique |
| Backend runtime | Node.js | ES Modules (`"type": "module"`) |
| Backend framework | Express | 5.2.1 |
| GCP auth | google-auth-library | 10.5.0 (Application Default Credentials) |
| Rate limiting | express-rate-limit | 7.5.0 |
| WebSocket | ws | 8.18.0 |
| Dev tooling | nodemon | 3.1.11 |
| Process runner | concurrently | root devDependency |

---

## Flow Field — Core Algorithm

The centrepiece of the site. Lives entirely in `frontend/components/FlowField.tsx`.

### Particle System

- **2,500 particles** stored as `Float32Array` (typed array for performance).
- Each particle has: `x`, `y`, `age`, `lifespan`, `hue`.
- Hue range: **200–260° HSL** (blue-cyan spectrum).
- Lifespan: `baseLifespan + random(0–200)` frames; opacity follows a sine curve from birth to death, giving smooth fade in/out.

### Flow Field Formula

At each frame, every particle samples the field at its current position:

```
angle = (sin(x * zoom + time * 0.001)
       + cos(y * zoom + time * 0.002)
       + sin((x + y) * zoom * 0.5)) * π
```

- `zoom` (config) — controls frequency/scale; low values = wide gentle waves, high values = tight chaotic swirls.
- `time` — increments each frame; drives animation.
- `driftX / driftY` (config) — accumulate into `fieldOffsetX/Y` each frame, panning the field.
- Velocity is derived from `angle`: `vx = cos(angle) * speed`, `vy = sin(angle) * speed`.

### Two-Canvas Rendering

A common artefact with transparent trail techniques is a grey fringe on dark backgrounds. This project solves it with **two canvases**:

1. **Main canvas** — cleared to solid `#050505` (near-black) every frame; particles are drawn here.
2. **Offscreen trail canvas** — receives particle trail line segments; uses `destination-out` composite to fade existing trails each frame (controlled by `trailOpacity`).

Both canvases are composited on the visible element. This keeps background a true black with no grey contamination.

### Config State

`FlowConfig` is defined in `types.ts` and lifted to `App.tsx` so it persists across route navigation:

| Property | Default | Range | Effect |
|---|---|---|---|
| `speed` | 1.2 | 0.1–5.0 | Particle movement velocity |
| `trailOpacity` | 0.05 | 0.01–0.3 | Trail fade rate (higher = longer trails) |
| `zoom` | 0.002 | 0.0005–0.01 | Field frequency/scale |
| `baseLifespan` | 50 | 10–400 | Base particle lifetime (frames) |
| `driftX` | 0 | -5–5 | Horizontal field pan speed |
| `driftY` | 0 | -5–5 | Vertical field pan speed |

The `FlowField` component stores `config` in a `useRef` so animation frame callbacks always read the latest values without causing re-renders.

---

## Backend — API Proxy Server

`backend/server.js` is a **security-conscious proxy** between the frontend and Google Cloud Vertex AI. The frontend never holds a GCP service account token; the backend fetches one per-request using Application Default Credentials.

### Request Flow

```
Frontend fetch(aiplatform.googleapis.com/...)
  → vertex-ai-proxy-interceptor.js intercepts
  → POST /api-proxy  { url, headers, method, body }
  → backend validates X-App-Proxy header
  → backend pattern-matches URL to API_CLIENT_MAP entry
  → backend calls GoogleAuth().getAccessToken()
  → backend forwards to actual GCP endpoint with Bearer token
  → response (streaming SSE or JSON) returned to frontend
```

### API Client Map

Three registered handlers:

| Key | GCP Endpoint Pattern | Streaming |
|---|---|---|
| `VertexGenAi:generateContent` | `aiplatform.clients6.google.com/v{{version}}/projects/.../models/{{model}}:generateContent` | No |
| `VertexGenAi:predict` | `aiplatform.clients6.google.com/v{{version}}/projects/.../models/{{model}}:predict` | No |
| `VertexGenAi:streamGenerateContent` | `aiplatform.clients6.google.com/v{{version}}/projects/.../models/{{model}}:streamGenerateContent` | Yes (SSE) |

### Security Layers

1. **SSRF allowlist** — only `aiplatform.clients6.google.com` is an allowed upstream host; all others are rejected before any outbound request.
2. **Proxy header** — every request must include `X-App-Proxy: <PROXY_HEADER>` matching the env var value.
3. **Rate limiting** — 100 requests per IP per 15-minute window via `express-rate-limit`.
4. **Pattern validation** — URL must match a known pattern in `API_CLIENT_MAP`; unrecognised URLs are rejected.
5. **Localhost bind** — server binds to `127.0.0.1` only (not `0.0.0.0`), so it is never accessible from the network.

### WebSocket Proxy (`/ws-proxy`)

The backend also proxies WebSocket connections for the Vertex AI Live API:

- Frontend connects to `/ws-proxy?target={encoded-upstream-url}`.
- Backend decodes target, validates against same allowlist, converts `global` region to `us-central1`.
- Maintains bidirectional proxy between frontend WebSocket and upstream GCP WebSocket.

### Environment Variables (`.env.local`)

| Variable | Example | Purpose |
|---|---|---|
| `API_BACKEND_HOST` | `127.0.0.1` | Bind address |
| `API_BACKEND_PORT` | `5000` | Listen port |
| `API_PAYLOAD_MAX_SIZE` | `7mb` | Express body size limit |
| `GOOGLE_CLOUD_LOCATION` | `global` | GCP region |
| `GOOGLE_CLOUD_PROJECT` | `cs-poc-sqvm0fwqoukozwpq4icat2k` | GCP project ID |
| `PROXY_HEADER` | `a7fzaYaTpd0Tpa7en3zTWGsOcAfRCebu` | Secret header value |

---

## Frontend — Fetch/WebSocket Interception

`frontend/vertex-ai-proxy-interceptor.js` is loaded **before** React in `index.tsx`. It monkey-patches `window.fetch` and `window.WebSocket`.

**For fetch:** Any call whose URL matches `aiplatform.googleapis.com` with a recognised path structure is repackaged as a POST to `/api-proxy` with the `X-App-Proxy` header added.

**For WebSocket:** Any `new WebSocket(url)` targeting `aiplatform.googleapis.com` is redirected to `/ws-proxy?target={encoded-url}`.

The interceptor validates URL structure before proxying and logs all intercepts to the browser console.

---

## Frontend Pages

### Home (`/`)
Hero section ("Creative Developer" gradient heading) plus a **real-time control panel** on the right. Six sliders update `FlowConfig` state immediately, changing the running animation without a page reload.

### Projects (`/projects`)
2-column responsive grid of 4 demo project cards. Each has a 16:9 placeholder image, title, description, and tech tags. Hover causes image zoom and border lightening.

### About (`/about`)
Profile image (grayscale, colour on hover) alongside bio text and a list of core technologies.

### Work History (`/work`)
Vertical timeline with three past roles, glowing dot markers, and period badges on each card.

---

## Navigation

`Navbar.tsx` renders a fixed, centred pill at the top of every page:
- Glassmorphism: `bg-black/40 backdrop-blur-xl border border-white/10`.
- An animated sliding ghost pill follows the cursor across nav links on hover (position tracked via `onMouseEnter`, animated with CSS `transition`).
- Uses React Router's `NavLink` for active-link styling.

---

## Vite Dev Proxy

`frontend/vite.config.ts` proxies two paths during development so the frontend can reach the backend without CORS issues:

```
/api-proxy  →  http://localhost:5000
/ws-proxy   →  ws://localhost:5000   (WebSocket)
```

In production, a real reverse proxy (nginx, Cloudflare, etc.) would need to do the same.

---

## Unused / Reference Files

- `frontend/components/ParticleBackground.tsx` — an earlier, simpler particle system with mouse repulsion and inter-particle connecting lines. Not imported in `App.tsx`. Kept as a reference implementation.

---

## Known Gotchas

- **Tailwind via CDN** — there is no PostCSS build step. Dynamic class names are fully supported, but purging unused styles does not happen. For production optimisation, consider migrating to the Tailwind CLI or PostCSS plugin.
- **HashRouter** — URLs are hash-based (`/#/projects`). If deploying to a server that needs real URLs, swap to `BrowserRouter` and configure the server to serve `index.html` for all routes.
- **GCP ADC required** — the backend will fail to start cleanly without `gcloud auth application-default login` having been run on the host machine. The error surfaces as a 500 from `/api-proxy`.
- **`process.env.API_KEY` in vite.config.ts** — this `define` is a placeholder and is not actually used anywhere in the frontend codebase.
- **`ParticleBackground.tsx`** — imports are unused; do not delete without checking if there is a future plan to expose it.

---

## Changelog

| Date | Who | Change |
|---|---|---|
| 2026-06-10 | Claude (claude-sonnet-4-6) | Created CLAUDE.md — initial project documentation |
| 2026-06-10 | Claude (claude-sonnet-4-6) | Memory optimisations: trail canvas dropped to 1x DPR (~24 MB saving on retina); per-particle HSLA strings replaced with `globalAlpha` + 360-entry hue colour table; `fieldOffsetX/Y` wrapped at `FIELD_PERIOD`; `Math.PI` cached as `PI` constant |
| 2026-06-10 | Claude (claude-sonnet-4-6) | Installed missing `@types/react` and `@types/react-dom` dev dependencies |
| 2026-06-10 | Claude (claude-sonnet-4-6) | Time-complexity optimisations: (1) draw-call batching — particles bucketed by 8 opacity × 8 hue levels, reducing 2 500 `stroke()` calls to ≤64; (2) precomputed angle grid at 32 px cells storing `cos`/`sin` of field angle, bilinearly interpolated per particle; (3) angle-addition identity for dynamic hue — `sinI`/`cosI` tables precomputed at startup, 2 trig calls/frame instead of 2 500; (4) sin lookup table (1 024 entries) for opacity envelope; (5) all simulation moved to `frontend/workers/flowFieldWorker.ts` via `OffscreenCanvas.transferControlToOffscreen()`, main thread drives vsync via RAF tick messages |
| 2026-06-10 | Claude (claude-sonnet-4-6) | Reverted change 5 (Web Worker). Per-frame `postMessage` decoupled rendering from vsync, introduced timing jitter, and GPU contention between the worker canvas and the compositor degraded INP to 656 ms. Changes 1–4 remain; all simulation now runs directly in the RAF loop on the main thread. `flowFieldWorker.ts` retained but unused. |
| 2026-06-10 | Claude (claude-sonnet-4-6) | Reverted changes 1 (bucket draw calls) and 2 (angle grid) — both degraded INP further to 872 ms. The angle grid added a fixed-cost 2040-cell nested loop + memory writes each frame; the bucket sort added Float32Array traffic before every draw phase. The JIT-compiled per-particle loop outperforms both at 2500 particles. Changes 3 (angle-addition identity for hue) and 4 (sin table for opacity) retained — they are zero-overhead in-loop swaps. |
| 2026-06-11 | Claude (claude-sonnet-4-6) | Fixed grey background drift. `destination-out` fade used exponential alpha decay (alpha × (1−t) per frame) which never reaches true zero — residual colored alpha on the trail canvas composited to a grey tint, worst at low trailOpacity. Replaced the two-canvas architecture with a single opaque (`alpha:false`) canvas. Trail fade is now `source-over` fill with `rgba(5,5,5,trailOpacity)`, which blends every pixel towards exactly `#050505` each frame. Offscreen trail canvas removed. |
| 2026-06-11 | Claude (claude-sonnet-4-6) | Fixed grey drift (correct fix). Reverted single-canvas source-over approach. Root cause: Canvas 2D stores pixels as 8-bit integers; `(1−t)×N` rounds back to `N` for all `N ≤ 0.5/t`, creating permanent stuck residuals. At trailOpacity=0.3, values ≤1 are stuck (imperceptible). At trailOpacity=0.01, values ≤50 are stuck (visible grey haze). No target colour change fixes this — it is a rounding trap. Restored two-canvas architecture: trail canvas (`alpha:true`, 1x DPR) fades via `destination-out` so trail alpha decays towards 0 (transparent), never towards a grey value. Main canvas (`alpha:false`) is cleared to solid black each frame then receives `drawImage(trailCanvas)`. Near-zero-alpha trail pixels contribute <1/255 to the output and round to black. Background is always exactly black. |
