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
    ├── tsconfig.json             # TS config: moduleResolution bundler, allowImportingTsExtensions, noEmit
    ├── vite-env.d.ts             # Vite client types + declare module '*.css'
    ├── index.html                # HTML entry — Tailwind CDN, Inter font, dark theme
    ├── index.tsx                 # React 18 createRoot mount
    ├── App.tsx                   # Root component: scrolling sections + shared FlowConfig state + PanelMaskProvider
    ├── types.ts                  # FlowConfig TypeScript interface
    ├── PanelMaskContext.tsx      # Panel masking context, provider, and hooks
    ├── vite.config.ts            # Vite config: dev proxy, path alias @
    ├── vertex-ai-proxy-interceptor.js  # Intercepts fetch/WebSocket to Vertex AI
    ├── metadata.json             # Project name/description metadata
    ├── components/
    │   ├── FlowField.tsx         # Core canvas animation — the flow field background
    │   ├── Navbar.tsx            # Former route navigation (unused)
    │   └── ParticleBackground.tsx  # Alternate particle system (unused, kept for reference)
    └── pages/
        ├── Home.tsx              # Hero + real-time config control panel
        ├── Home.css              # Semantic CSS for Home page
        ├── Projects.tsx          # Selected résumé-based project grid
        ├── Projects.css          # Semantic CSS for Projects page
        ├── About.tsx             # Bio, education, award, links and skills
        ├── About.css             # Semantic CSS for About page
        ├── WorkHistory.tsx       # Vertical timeline of résumé roles
        └── WorkHistory.css       # Semantic CSS for WorkHistory page
```

---

## Technology Stack

| Layer | Technology | Version / Notes |
|---|---|---|
| Frontend framework | React | latest |
| Language | TypeScript | latest |
| Build tool | Vite | latest, with `@vitejs/plugin-react` |
| Page structure | React sections | Single scrolling page; no route navigation |
| Styling | Tailwind CSS | CDN (no PostCSS build step) |
| Font | Inter | Google Fonts CDN |
| Canvas rendering | HTML5 Canvas 2D API | layered canvas composite technique |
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

### Trail Rendering

The opaque main canvas is filled with `#050505` each frame. Two transparent trail layers alternate every 120 frames. Both fade using `destination-out`; the inactive layer also fades to zero during composition and is cleared before reuse. A third offscreen canvas combines them for the normal rendering and post-processing passes. This bounds trail lifetime and prevents residual pixels from accumulating due to 8-bit rounding, while avoiding an abrupt clear. Offscreen canvases use 1x DPR.

### Config State

`FlowConfig` is defined in `types.ts` and held in `App.tsx` for the entire scrolling page:

| Property | Default | Range | Effect |
|---|---|---|---|
| `speed` | 1.0 | 0.1–5.0 | Particle movement velocity |
| `trailOpacity` | 0.03 | 0.01–0.3 | Trail fade rate (higher = longer trails) |
| `zoom` | 0.002 | 0.0005–0.01 | Field frequency/scale |
| `baseLifespan` | 50 | 10–400 | Base particle lifetime (frames) |
| `driftX` | 0 | -5–5 | Horizontal field pan speed |
| `driftY` | 0 | -5–5 | Vertical field pan speed |
| `postProcess` | `'bloom'` | none/bloom/neon/chromatic/godRays | Post-processing effect applied inside panels |
| `postProcessStrength` | 20 | 0–20 | Intensity of the active post-process effect |
| `colorMode` | `'slider'` | random/lifetime/slider | How particle hue is assigned |
| `hueStart` | 200 | 0–359 | Start of hue range (or birth hue in lifetime mode) |
| `hueEnd` | 260 | 0–359 | End of hue range (or death hue in lifetime mode) |
| `hueSpread` | 89 | 1–360 | Width of the sliding hue band (slider mode only) |
| `hueSliderSpeed` | 0.12 | 0.01–2 | Degrees per frame the hue band advances (slider mode) |
| `vignette` | false | toggle | Radial gradient darkens edges |
| `scanlines` | false | toggle | 1×2 repeating CRT scanline overlay |
| `blur` | true | toggle | Soft-blur effect applied to the trail canvas |
| `blurStrength` | 7.5 | 0.5–20 | Blur radius in px |
| `blurBefore` | true | toggle | Apply blur before (true) or after (false) post-process |
| `scrollBlur` | 30 | 0–30 | Maximum background blur in px when scrolling away from Home |
| `speedTrails` | false | toggle | Multi-step ghost trail behind each particle |
| `speedTrailSteps` | 3 | 2–8 | Number of ghost copies per particle |
| `backgroundReveal` | false | legacy | Retained in the config but unused by the scrolling layout |
| `bgBlur` | 20 | legacy | Retained in the config but unused |
| `bgDim` | 0.12 | legacy | Retained in the config but unused |

The `FlowField` component stores `config` in a `useRef` so animation frame callbacks always read the latest values without causing re-renders.

### Post-Processing Effects

All effects operate across the full canvas. They composite the trail canvas additional times using screen blend mode:

- **bloom** — single blurred screen pass; glow without white clipping.
- **neon** — two screen passes: tight bright inner glow + wide soft outer halo.
- **chromatic** — two hue-rotated screen passes offset in opposite X directions; warm fringe left, cool fringe right.
- **godRays** — 8 screen-blended copies scaled outward from screen centre; simulates light shaft scatter.

### Scrolling Background

All four sections are mounted together in `App.tsx`, ordered Home, Projects, About, and Work History. The fixed flow field renders across the whole viewport. As the visitor scrolls through the first 70% of the Home section, a CSS blur increases from 0 to the configured `scrollBlur` value (30px by default) and stays there for the remaining sections. The optional post-process blur is additive. The legacy panel registration context and hooks remain in the page components but no longer mask the canvas; the former Background Reveal controls are therefore hidden.

### CSS Architecture

All page styling lives in per-page `.css` files (`Home.css`, `About.css`, `WorkHistory.css`, `Projects.css`) with semantic class names. Tailwind utility classes are used only for layout primitives in JSX where a dedicated CSS class would be overkill. Important constraint: **`@apply` does not work with Tailwind CDN** — all CSS files must use real CSS properties, not Tailwind directives. Page text selection is disabled globally in `frontend/index.html`. Paragraph and body text use 85% white for readability. Responsive breakpoints use `@media (min-width: 768px)`. Home uses 10% horizontal spacing; Projects, About, and Work History use centered, width-limited layouts.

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
Hero section with a circular, backdrop-blurred down arrow linking to Projects that fades out over the first 40% of viewport scrolling, plus an optional floating **real-time control panel**. Set `SHOW_FIELD_SETTINGS` to `true` in `frontend/pages/Home.tsx` to show its button (hidden by default). Its controls update `FlowConfig` immediately. Save JSON downloads the complete configuration, and Load JSON validates a complete settings file before applying it. Validation lives in `frontend/flowConfigJson.ts`; invalid files leave the current settings unchanged.

### Projects (`#projects`)
Four selected projects drawn from the résumé: document automation, Power BI and Snowflake, JobGen's application agent, and Algothon automation. Cards identify the organisation and use text and technology tags rather than placeholder images.

### About (`#about`)
A résumé-based biography, UNSW education, ForgeHACK award, skills, contact links and a downloadable résumé sourced from `frontend/static/resume.pdf`.

### Work History (`#work`)
A timeline of the NSW Government Graduate Program, UNSW FinTech, JobGen, and tutoring roles, with dates and responsibilities from the résumé. Timeline dots are vertically centred on each card and horizontally centred over the timeline. The timeline and dots use the centre of the current particle hue range, updated by FlowField as the hue changes.

---

## Navigation

The site is a single scrolling page with no navigation tabs. Sections have `home`, `projects`, `about`, and `work` IDs. `Navbar.tsx` is retained as unused reference code.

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

- **Tailwind via CDN** — there is no PostCSS build step. Dynamic class names are fully supported, but purging unused styles does not happen. `@apply` is NOT supported — write real CSS properties in `.css` files. For production optimisation, consider migrating to the Tailwind CLI or PostCSS plugin.
- **Single page** — all sections are mounted together; section IDs can be used for in-page links.
- **GCP ADC required** — the backend will fail to start cleanly without `gcloud auth application-default login` having been run on the host machine. The error surfaces as a 500 from `/api-proxy`.
- **`process.env.API_KEY` in vite.config.ts** — this `define` is a placeholder and is not actually used anywhere in the frontend codebase.
- **`ParticleBackground.tsx`** — imports are unused; do not delete without checking if there is a future plan to expose it.
- **`allowImportingTsExtensions` requires `noEmit: true`** — these two tsconfig options must be set together; TypeScript enforces this. Vite handles actual emit so `noEmit` is safe.
- **Hooks in `.map()`** — React hooks cannot be called inside `.map()` callbacks. Any component that needs `usePanelRegistration` (or any hook) must be extracted as a named sub-component (`JobCard`, `ProjectCard`).
- **Legacy panel registration** — the context and registrations remain, but the scrolling background no longer uses them for clipping.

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
| 2026-06-12 | Claude (claude-sonnet-4-6) | Extracted per-page CSS files (`Home.css`, `About.css`, `WorkHistory.css`, `Projects.css`) with semantic class names. All inline Tailwind utility classes moved to CSS; `@apply` not used (incompatible with CDN). Created `frontend/tsconfig.json` (moduleResolution: bundler, allowImportingTsExtensions, noEmit) and `frontend/vite-env.d.ts` (Vite client types + `declare module '*.css'`). |
| 2026-06-12 | Claude (claude-sonnet-4-6) | Added extended FlowConfig fields (user-implemented): `postProcess`, `postProcessStrength`, `colorMode`, `hueStart/End/Spread/SliderSpeed`, `vignette`, `scanlines`, `blur/blurStrength/blurBefore`, `speedTrails/speedTrailSteps`. Config panel in Home.tsx expanded with corresponding UI controls for all these fields. |
| 2026-06-12 | Claude (claude-sonnet-4-6) | Panel masking system. Created `PanelMaskContext.tsx` with `PanelMaskProvider`, `usePanelMask`, `usePanelRegistration`. Wrapped `App.tsx` in `PanelMaskProvider`. Modified `FlowField.tsx` to clip particle rendering to registered panel bounding rects (rounded-rect path via `arcTo`, `PANEL_RADIUS = 16`), keeping the rest of the canvas solid `#050505`. Added `usePanelRegistration` to `Home.tsx` (hero panel) and `About.tsx` (about panel). Extracted `JobCard` sub-component in `WorkHistory.tsx` and `ProjectCard` sub-component in `Projects.tsx` so each card can call `usePanelRegistration` at the top level (hooks cannot be called inside `.map()`). |
| 2026-06-12 | Claude (claude-sonnet-4-6) | Fixed panel clip accuracy. Replaced cached `panelRectsRef` (stale on initial layout) with `panelElementsRef` (raw `Set<HTMLElement>`). FlowField now calls `getBoundingClientRect()` directly on each element every RAF frame — always pixel-accurate, eliminates unblurred bottom strip caused by stale rect height. Also added "no panels" early-return guard: when `panels.size === 0`, render loop fills canvas solid and returns immediately, preventing unblurred particle flash during the route-change → registration gap. |
| 2026-06-12 | Claude (claude-sonnet-4-6) | Added Background Reveal feature. New `FlowConfig` fields: `backgroundReveal` (toggle), `bgBlur` (0–100 px), `bgDim` (0–1). When enabled, FlowField draws an additional full-screen blurred+dimmed `drawImage(trailCanvas)` pass before the panel clip, then resets to `#050505` inside the clip so panels always show the full-fidelity unblurred field. UI controls added to Home.tsx config panel. |
| 2026-07-12 | Claude (claude-sonnet-5) | Home page now renders the flow field unmasked across the entire background. `FlowField.tsx` uses `useLocation()` to track the current route in `isHomeRef`; when on `/`, the render loop skips the no-panels bail-out, the panel clip path/`ctx.clip()`, and the background-reveal pass, drawing the trail canvas and all post-process effects full-screen. All other routes (`/about`, `/work`, `/projects`) are unchanged and still clip particles to registered panel bounds. |

| 2026-11-27 | Codex | Combined Home, Projects, About, and Work History into one scrolling page; removed navigation tabs and made the full-screen field progressively blur while scrolling away from Home. |
| 2026-11-27 | Codex | Added a Scroll Blur slider to control the maximum blur applied as the visitor leaves Home. |
| 2026-11-27 | Codex | Bounded particle trail lifetime with alternating, gradually faded trail layers to prevent residual pixels from accumulating on the background. |
| 2026-11-27 | Codex | Removed section width caps and set horizontal spacing to 2% in the page CSS files. |
| 2026-11-27 | Codex | Increased section horizontal spacing from 2% to 10%. |
| 2026-11-27 | Codex | Restored the original centered widths and spacing for Projects, About, and Work History; retained Home spacing. |
| 2026-11-27 | Codex | Updated field defaults to the selected values and added validated JSON settings import and export. |
| 2026-11-27 | Codex | Hid the settings button by default; `SHOW_FIELD_SETTINGS` in Home.tsx enables the panel and JSON controls. |
| 2026-12-03 | Codex | Replaced placeholder projects, biography, skills and work history with résumé-based content; preserved the Home professional summary. |
| 2026-12-03 | Codex | Added a circular backdrop-blurred scroll indicator on Home linking to Projects. |
| 2026-12-03 | Codex | Made the Home scroll indicator fade out as the visitor scrolls down and reappear on return. |
| 2026-12-03 | Codex | Disabled text selection across the page. |
| 2026-12-03 | Codex | Vertically centred the work-history timeline dots on their cards. |
| 2026-12-03 | Codex | Matched the work-history timeline and dots to the flow field’s current hue range. |
| 2026-12-03 | Codex | Centred the work-history timeline dots horizontally over the timeline. |
| 2026-12-03 | Codex | Brightened portfolio paragraph and body text to 85% white. |

## GitHub Pages deployment

Vite uses a relative asset base (`./`) so the same build works at the domain root or a repository subpath. `.github/workflows/deploy.yml` builds the frontend with Node 22 and deploys it to GitHub Pages on pushes to `master` or manual dispatch. Set the repository's Pages source to GitHub Actions. The URL itself is determined by GitHub: the `portfolio` repository uses `/portfolio/` unless a custom domain or the `prith82003.github.io` user-site repository is used. GitHub Pages only serves the static frontend; proxy-backed API features need a separate server.

| 2026-12-03 | Codex | Added a résumé download, relative Vite asset paths, and a GitHub Pages deployment workflow. |
