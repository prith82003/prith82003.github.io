import type { FlowConfig } from '../types.ts';

// ─── Constants ────────────────────────────────────────────────────────────────

const PARTICLE_COUNT    = 2500;
const GRID_CELL         = 32;          // px between precomputed field samples
const NUM_OP_BUCKETS    = 8;           // opacity quantisation levels
const NUM_HUE_BUCKETS   = 8;           // hue quantisation levels
const NUM_BUCKETS       = NUM_OP_BUCKETS * NUM_HUE_BUCKETS;
const HUE_MIN           = 185;
const HUE_RANGE         = 90;          // 185–275
const OPACITY_MAX       = 0.8;
const SIN_TABLE_SIZE    = 1024;
const FIELD_PERIOD      = Math.PI * 2000;
const PI                = Math.PI;

// ─── One-time lookup tables ───────────────────────────────────────────────────

// Change 4: sin(0..π) lookup — replaces Math.sin per particle for the opacity envelope
const sinTable = new Float32Array(SIN_TABLE_SIZE);
for (let k = 0; k < SIN_TABLE_SIZE; k++) {
    sinTable[k] = Math.sin((k / SIN_TABLE_SIZE) * PI);
}

// Change 3: sin(i) / cos(i) for i = 0..PARTICLE_COUNT-1, used in dynamic hue
// via angle-addition identity: sin(T + i) = sin(T)cos(i) + cos(T)sin(i)
const sinI = new Float32Array(PARTICLE_COUNT);
const cosI = new Float32Array(PARTICLE_COUNT);
for (let k = 0; k < PARTICLE_COUNT; k++) {
    sinI[k] = Math.sin(k);
    cosI[k] = Math.cos(k);
}

// 360 pre-built hsl strings — no template literals in hot path
const hueColors = Array.from({ length: 360 }, (_, h) => `hsl(${h}, 80%, 60%)`);

// Change 1: midpoint opacity and hue for each of the 64 draw buckets
const bucketOpacity = new Float32Array(NUM_BUCKETS);
const bucketHue     = new Float32Array(NUM_BUCKETS);
for (let ob = 0; ob < NUM_OP_BUCKETS; ob++) {
    for (let hb = 0; hb < NUM_HUE_BUCKETS; hb++) {
        const b         = ob * NUM_HUE_BUCKETS + hb;
        bucketOpacity[b] = ((ob + 0.5) / NUM_OP_BUCKETS)  * OPACITY_MAX;
        bucketHue[b]     = HUE_MIN + ((hb + 0.5) / NUM_HUE_BUCKETS) * HUE_RANGE;
    }
}

// Change 1: segment storage — pre-allocated worst-case (all particles in one bucket)
const bucketSegments = Array.from({ length: NUM_BUCKETS }, () => new Float32Array(PARTICLE_COUNT * 4));
const bucketCounts   = new Uint16Array(NUM_BUCKETS);

// ─── Particle state ───────────────────────────────────────────────────────────

const positions = new Float32Array(PARTICLE_COUNT * 2);
const hues      = new Float32Array(PARTICLE_COUNT);
const ages      = new Float32Array(PARTICLE_COUNT);
const lifespans = new Float32Array(PARTICLE_COUNT);

// ─── Canvas handles ───────────────────────────────────────────────────────────

let canvas: OffscreenCanvas | null      = null;
let ctx: OffscreenCanvasRenderingContext2D | null    = null;
let trailCanvas: OffscreenCanvas | null = null;
let trailCtx: OffscreenCanvasRenderingContext2D | null = null;

// ─── Mutable frame state ──────────────────────────────────────────────────────

let config: FlowConfig = { speed: 1.2, trailOpacity: 0.05, zoom: 0.002, baseLifespan: 50, driftX: 0, driftY: 0 };
let trailFadeStyle     = `rgba(0, 0, 0, ${config.trailOpacity})`;

let width  = 0;
let height = 0;
let dpr    = 1;
let time   = 0;

let fieldOffsetX = 0;
let fieldOffsetY = 0;

// Change 2: angle grid — stores cos and sin of the field angle at each cell,
// so bilinear interpolation operates on unit-vector components, not raw angles.
// This avoids angular wrap-around artefacts with no extra trig cost.
let gridCols = 0;
let gridRows = 0;
let cosGrid  = new Float32Array(0);
let sinGrid  = new Float32Array(0);

// Reusable output slots — avoids per-call array allocation in sampleVelocity
let resultVX = 0;
let resultVY = 0;

// ─── Particle helpers ─────────────────────────────────────────────────────────

const resetParticle = (i: number) => {
    positions[i * 2]     = Math.random() * width;
    positions[i * 2 + 1] = Math.random() * height;
    ages[i]      = 0;
    lifespans[i] = config.baseLifespan + Math.random() * 200;
    hues[i]      = 200 + Math.random() * 60;
};

const initParticles = () => {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        resetParticle(i);
        ages[i] = Math.random() * lifespans[i];
    }
};

// ─── Canvas resize ────────────────────────────────────────────────────────────

const resizeCanvases = (newWidth: number, newHeight: number, newDpr: number) => {
    if (!canvas || !ctx || !trailCanvas || !trailCtx) return;

    width  = newWidth;
    height = newHeight;
    dpr    = newDpr;

    if (width === 0 || height === 0) return;

    canvas.width  = width  * dpr;
    canvas.height = height * dpr;
    // setTransform resets any prior scale — avoids compounding on repeated resizes
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Trail canvas stays at 1x: soft trails don't need DPR sharpness
    trailCanvas.width  = width;
    trailCanvas.height = height;

    // Rebuild angle grid for new dimensions
    gridCols = Math.ceil(width  / GRID_CELL) + 1;
    gridRows = Math.ceil(height / GRID_CELL) + 1;
    cosGrid  = new Float32Array(gridCols * gridRows);
    sinGrid  = new Float32Array(gridCols * gridRows);

    initParticles();
};

// ─── Change 2: precomputed angle grid ─────────────────────────────────────────

const updateAngleGrid = () => {
    const zoom = config.zoom;
    const t001 = time * 0.001;
    const t002 = time * 0.002;

    for (let row = 0; row < gridRows; row++) {
        const wy      = row * GRID_CELL + fieldOffsetY;
        const cosPart = Math.cos(wy * zoom + t002);
        const rowBase = row * gridCols;

        for (let col = 0; col < gridCols; col++) {
            const wx    = col * GRID_CELL + fieldOffsetX;
            const angle = (
                Math.sin(wx * zoom + t001) +
                cosPart +
                Math.sin((wx + wy) * zoom * 0.5)
            ) * PI;
            const idx       = rowBase + col;
            cosGrid[idx]    = Math.cos(angle);
            sinGrid[idx]    = Math.sin(angle);
        }
    }
};

// Bilinear interpolation of precomputed cos/sin grids.
// Writes into resultVX / resultVY to avoid tuple allocation per call.
const sampleVelocity = (px: number, py: number, speed: number) => {
    const gc   = px / GRID_CELL;
    const gr   = py / GRID_CELL;
    const col0 = gc | 0;
    const row0 = gr | 0;
    const col1 = col0 + 1 < gridCols ? col0 + 1 : col0;
    const row1 = row0 + 1 < gridRows ? row0 + 1 : row0;
    const tx   = gc - col0;
    const ty   = gr - row0;

    const i00 = row0 * gridCols + col0;
    const i10 = row0 * gridCols + col1;
    const i01 = row1 * gridCols + col0;
    const i11 = row1 * gridCols + col1;

    const w00 = (1 - tx) * (1 - ty);
    const w10 = tx       * (1 - ty);
    const w01 = (1 - tx) * ty;
    const w11 = tx       * ty;

    resultVX = (cosGrid[i00] * w00 + cosGrid[i10] * w10 + cosGrid[i01] * w01 + cosGrid[i11] * w11) * speed;
    resultVY = (sinGrid[i00] * w00 + sinGrid[i10] * w10 + sinGrid[i01] * w01 + sinGrid[i11] * w11) * speed;
};

// ─── Render ───────────────────────────────────────────────────────────────────

const render = () => {
    if (!ctx || !trailCtx || !trailCanvas || width === 0 || height === 0 || trailCanvas.width === 0) return;

    time += 1;

    fieldOffsetX = (fieldOffsetX + config.driftX) % FIELD_PERIOD;
    fieldOffsetY = (fieldOffsetY + config.driftY) % FIELD_PERIOD;

    // Change 2: rebuild field grid once per frame
    updateAngleGrid();

    // Clear main canvas
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, width, height);

    // Fade trail canvas; globalAlpha must be 1 so the fade strength is solely
    // determined by the rgba alpha in trailFadeStyle
    trailCtx.globalAlpha = 1;
    trailCtx.globalCompositeOperation = 'destination-out';
    trailCtx.fillStyle = trailFadeStyle;
    trailCtx.fillRect(0, 0, width, height);
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.lineWidth = 1.5;

    // Change 1: reset bucket counts
    bucketCounts.fill(0);

    // Change 3: frame-constant trig for angle-addition identity
    const sinT  = Math.sin(time * 0.005);
    const cosT  = Math.cos(time * 0.005);
    const speed = config.speed;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        ages[i]++;
        if (ages[i] >= lifespans[i]) resetParticle(i);

        const x = positions[i * 2];
        const y = positions[i * 2 + 1];

        // Change 2: grid lookup replaces per-particle trig formula + cos/sin of angle
        sampleVelocity(x, y, speed);
        const vx = resultVX;
        const vy = resultVY;

        // Change 4: sin table lookup replaces Math.sin for opacity envelope
        const lifeRatio = ages[i] / lifespans[i];
        const sinIdx    = (lifeRatio * SIN_TABLE_SIZE) | 0;
        const opacity   = sinTable[sinIdx < SIN_TABLE_SIZE ? sinIdx : SIN_TABLE_SIZE - 1] * OPACITY_MAX;

        // Change 3: angle-addition identity — 2 trig calls per frame, not 2500
        const dynamicHue = hues[i] + (sinT * cosI[i] + cosT * sinI[i]) * 15;

        // Change 1: place segment into the correct draw bucket
        const opBucket  = Math.min(NUM_OP_BUCKETS  - 1, (opacity / OPACITY_MAX * NUM_OP_BUCKETS)  | 0);
        const hueBucket = Math.min(NUM_HUE_BUCKETS - 1, Math.max(0, ((dynamicHue - HUE_MIN) / HUE_RANGE * NUM_HUE_BUCKETS) | 0));
        const bIdx      = opBucket * NUM_HUE_BUCKETS + hueBucket;

        const off    = bucketCounts[bIdx] * 4;
        const segs   = bucketSegments[bIdx];
        segs[off]     = x;
        segs[off + 1] = y;
        segs[off + 2] = x + vx * 2.5;
        segs[off + 3] = y + vy * 2.5;
        bucketCounts[bIdx]++;

        let newX = x + vx;
        let newY = y + vy;
        if (newX < 0)      newX = width;
        if (newX > width)  newX = 0;
        if (newY < 0)      newY = height;
        if (newY > height) newY = 0;
        positions[i * 2]     = newX;
        positions[i * 2 + 1] = newY;
    }

    // Change 1: one stroke() call per non-empty bucket instead of per particle
    for (let b = 0; b < NUM_BUCKETS; b++) {
        const count = bucketCounts[b];
        if (count === 0) continue;

        trailCtx.globalAlpha = bucketOpacity[b];
        trailCtx.strokeStyle = hueColors[((Math.round(bucketHue[b]) % 360) + 360) % 360];
        trailCtx.beginPath();

        const segs = bucketSegments[b];
        for (let s = 0; s < count; s++) {
            const o = s * 4;
            trailCtx.moveTo(segs[o], segs[o + 1]);
            trailCtx.lineTo(segs[o + 2], segs[o + 3]);
        }

        trailCtx.stroke();
    }

    ctx.drawImage(trailCanvas, 0, 0, width, height);
};

// ─── Change 5: message handler ────────────────────────────────────────────────

self.onmessage = (e: MessageEvent) => {
    const { type } = e.data;

    if (type === 'init') {
        canvas      = e.data.canvas as OffscreenCanvas;
        ctx         = canvas.getContext('2d', { alpha: false }) as OffscreenCanvasRenderingContext2D;
        trailCanvas = new OffscreenCanvas(1, 1);
        trailCtx    = trailCanvas.getContext('2d', { alpha: true }) as OffscreenCanvasRenderingContext2D;
        config      = e.data.config;
        trailFadeStyle = `rgba(0, 0, 0, ${config.trailOpacity})`;

    } else if (type === 'tick') {
        render();

    } else if (type === 'resize') {
        resizeCanvases(e.data.width, e.data.height, e.data.dpr);

    } else if (type === 'config') {
        config = e.data.config;
        trailFadeStyle = `rgba(0, 0, 0, ${config.trailOpacity})`;
    }
};
