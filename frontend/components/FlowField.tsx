import React, { useRef, useEffect } from 'react';
import { FlowConfig } from '../types.ts';
import { usePanelMask } from '../PanelMaskContext.tsx';

interface FlowFieldProps {
    config: FlowConfig;
}

// ── Module-level lookup tables (allocated once on load) ───────────────────────

const PARTICLE_COUNT = 2500;

// Change 4: sin(0..π) table — replaces Math.sin per particle for opacity envelope
const SIN_TABLE_SIZE = 1024;
const sinTable = new Float32Array(SIN_TABLE_SIZE);
for (let k = 0; k < SIN_TABLE_SIZE; k++) {
    sinTable[k] = Math.sin((k / SIN_TABLE_SIZE) * Math.PI);
}

// Change 3: per-index sin/cos for angle-addition identity sin(T+i) = sinT·cos(i)+cosT·sin(i)
// Reduces dynamic-hue cost from 2500 Math.sin calls/frame to 2
const sinI = new Float32Array(PARTICLE_COUNT);
const cosI = new Float32Array(PARTICLE_COUNT);
for (let k = 0; k < PARTICLE_COUNT; k++) {
    sinI[k] = Math.sin(k);
    cosI[k] = Math.cos(k);
}

// 360 pre-built hsl strings — no template literals in the hot path
const hueColors = Array.from({ length: 360 }, (_, h) => `hsl(${h}, 80%, 60%)`);

// Border-radius of all glass panels (1rem at default font size).
const PANEL_RADIUS = 16;

// ── Component ─────────────────────────────────────────────────────────────────

const FlowField: React.FC<FlowFieldProps> = ({ config }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const configRef = useRef<FlowConfig>(config);
    const { panelElementsRef } = usePanelMask();

    useEffect(() => {
        configRef.current = config;
    }, [config]);

    useEffect(() => {
        if (!canvasRef.current) return;
        // Blur is a CSS-level effect applied to the whole canvas element.
        // Bloom is handled inside the render loop via ctx.filter + screen blend.
        // blur-after is CSS-level so it applies to the fully-composited frame.
        // blur-before is handled inside the RAF loop via ctx.filter on drawImage.
        canvasRef.current.style.filter =
            config.blur && !config.blurBefore && config.blurStrength > 0
                ? `blur(${config.blurStrength}px)`
                : 'none';
    }, [config.blur, config.blurStrength, config.blurBefore]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        // Main canvas: alpha:false (always opaque). Cleared to solid black each frame.
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        // Trail canvas: alpha:true, 1x DPR. Particles draw here; trails fade via
        // destination-out (alpha decay toward 0). Composited onto main canvas each frame.
        // Trails stored as colored + alpha — they decay to transparent, never towards grey.
        const trailCanvas = document.createElement('canvas');
        const trailCtx = trailCanvas.getContext('2d', { alpha: true });
        if (!trailCtx) return;

        let animationFrameId: number;

        const FIELD_PERIOD = Math.PI * 2000;
        const PI           = Math.PI;

        const positions = new Float32Array(PARTICLE_COUNT * 2);
        const hues      = new Float32Array(PARTICLE_COUNT);
        const ages      = new Float32Array(PARTICLE_COUNT);
        const lifespans = new Float32Array(PARTICLE_COUNT);

        let width            = window.innerWidth;
        let height           = window.innerHeight;
        let time             = 0;
        let fieldOffsetX     = 0;
        let fieldOffsetY     = 0;
        let hueSliderOffset  = 0;

        let vignetteGradient: CanvasGradient | null = null;
        let scanlinePattern: CanvasPattern | null = null;

        const resetParticle = (i: number) => {
            positions[i * 2]     = Math.random() * width;
            positions[i * 2 + 1] = Math.random() * height;
            ages[i]      = 0;
            lifespans[i] = configRef.current.baseLifespan + Math.random() * 200;
            // slider mode: store a random offset within the spread so particles
            // are distributed across the band; the band itself shifts each frame.
            hues[i] = configRef.current.colorMode === 'slider'
                ? Math.random() * configRef.current.hueSpread
                : configRef.current.hueStart + Math.random() * (configRef.current.hueEnd - configRef.current.hueStart);
        };

        const initParticles = () => {
            for (let i = 0; i < PARTICLE_COUNT; i++) {
                resetParticle(i);
                ages[i] = Math.random() * lifespans[i];
            }
        };

        const resizeCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            width  = window.innerWidth;
            height = window.innerHeight;
            if (width === 0 || height === 0) return;

            canvas.width  = width  * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            canvas.style.width  = `${width}px`;
            canvas.style.height = `${height}px`;

            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, width, height);

            // Trail canvas at 1x DPR — trails are soft by nature, upscaling is imperceptible.
            // Resizing clears the trail canvas (all pixels become transparent α=0), which is correct.
            trailCanvas.width  = width;
            trailCanvas.height = height;

            // Vignette: radial gradient from transparent centre to opaque black at corners.
            const cx = width / 2, cy = height / 2;
            const r  = Math.sqrt(cx * cx + cy * cy);
            vignetteGradient = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
            vignetteGradient.addColorStop(0, 'rgba(0,0,0,0)');
            vignetteGradient.addColorStop(1, 'rgba(0,0,0,0.85)');

            // Scanlines: 1×2 tile — top pixel dark, bottom pixel transparent — tiled to fill canvas.
            const slc = document.createElement('canvas');
            slc.width = 1; slc.height = 2;
            const slCtx = slc.getContext('2d')!;
            slCtx.fillStyle = 'rgba(0,0,0,0.13)';
            slCtx.fillRect(0, 0, 1, 1);
            scanlinePattern = ctx.createPattern(slc, 'repeat');

            initParticles();
        };

        const render = () => {
            if (width === 0 || height === 0) {
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            const cfg = configRef.current;

            // ── Fade existing trails ──────────────────────────────────────────
            // destination-out reduces trail alpha each frame:
            //   α_out = α_dst × (1 − trailOpacity)
            // Trails decay to fully transparent — not towards any grey target.
            // The single-canvas source-over fill approach suffered an 8-bit integer
            // rounding trap: (1−t)×N rounds back to N for all N ≤ 0.5/t, leaving
            // permanent residuals. destination-out has no such trap: alpha converges
            // to 0 because the formula has no non-zero floor.
            trailCtx.globalCompositeOperation = 'destination-out';
            trailCtx.globalAlpha = cfg.trailOpacity;
            trailCtx.fillStyle   = 'rgba(0,0,0,1)';
            trailCtx.fillRect(0, 0, width, height);
            trailCtx.globalCompositeOperation = 'source-over';

            // ── Draw new particle segments onto trail canvas ──────────────────
            trailCtx.lineWidth = 1.5;

            time            += 1;
            hueSliderOffset  = (hueSliderOffset + cfg.hueSliderSpeed) % 360;
            // fieldOffsetX = (fieldOffsetX + cfg.driftX) % FIELD_PERIOD;
            // fieldOffsetY = (fieldOffsetY + cfg.driftY) % FIELD_PERIOD;

            // Change 3: two trig calls per frame instead of 2500
            const sinT = Math.sin(time * 0.005);
            const cosT = Math.cos(time * 0.005);

            for (let i = 0; i < PARTICLE_COUNT; i++) {
                ages[i]++;
                if (ages[i] >= lifespans[i]) resetParticle(i);

                const x       = positions[i * 2];
                const y       = positions[i * 2 + 1];
                const sampleX = x + fieldOffsetX;
                const sampleY = y + fieldOffsetY;

                const angle = (
                    Math.sin(sampleX * cfg.zoom + time * 0.001) +
                    Math.cos(sampleY * cfg.zoom + time * 0.002) +
                    Math.sin((sampleX + sampleY) * cfg.zoom * 0.5)
                ) * PI;

                const vx = Math.cos(angle) * cfg.speed;
                const vy = Math.sin(angle) * cfg.speed;

                // Change 4: sin table lookup replaces Math.sin for the opacity envelope
                const lifeRatio = ages[i] / lifespans[i];
                const sinIdx    = (lifeRatio * SIN_TABLE_SIZE) | 0;
                const opacity   = sinTable[sinIdx < SIN_TABLE_SIZE ? sinIdx : SIN_TABLE_SIZE - 1] * 0.8;

                // Change 3: sin(T + i) = sinT·cosI[i] + cosT·sinI[i]
                // random:   fixed birth hue + animated shimmer (±15°)
                // lifetime: interpolates hueStart→hueEnd over the particle's life + small shimmer
                // slider:   particle's stored offset + a global offset that advances every frame,
                //           making the entire colour band slide continuously around the hue wheel
                const shimmer = sinT * cosI[i] + cosT * sinI[i];
                const hue = cfg.colorMode === 'lifetime'
                    ? cfg.hueStart + lifeRatio * (cfg.hueEnd - cfg.hueStart) + shimmer * 5
                    : cfg.colorMode === 'slider'
                        ? hueSliderOffset + hues[i]
                        : hues[i] + shimmer * 15;
                const hueIdx = ((Math.round(hue) % 360) + 360) % 360;
                trailCtx.strokeStyle = hueColors[hueIdx];

                if (cfg.speedTrails && cfg.speedTrailSteps > 1) {
                    const steps = cfg.speedTrailSteps;
                    for (let step = 0; step < steps; step++) {
                        const sx = x - vx * step;
                        const sy = y - vy * step;
                        // If the backward position crossed a boundary the particle
                        // recently wrapped — further steps are also out of bounds.
                        if (sx < 0 || sx > width || sy < 0 || sy > height) break;
                        trailCtx.globalAlpha = opacity * (1 - step / steps);
                        trailCtx.beginPath();
                        trailCtx.moveTo(sx, sy);
                        trailCtx.lineTo(sx + vx * 2.5, sy + vy * 2.5);
                        trailCtx.stroke();
                    }
                } else {
                    trailCtx.globalAlpha = opacity;
                    trailCtx.beginPath();
                    trailCtx.moveTo(x, y);
                    trailCtx.lineTo(x + vx * 2.5, y + vy * 2.5);
                    trailCtx.stroke();
                }

                let newX = x + vx;
                let newY = y + vy;
                if (newX < 0)      newX = width;
                if (newX > width)  newX = 0;
                if (newY < 0)      newY = height;
                if (newY > height) newY = 0;
                positions[i * 2]     = newX;
                positions[i * 2 + 1] = newY;
            }

            // ── Composite onto main canvas ────────────────────────────────────
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = '#050505';
            ctx.fillRect(0, 0, width, height);

            // Background reveal: draw a blurred + dimmed version of the flow field
            // across the entire canvas so the field bleeds through the dark background.
            if (cfg.backgroundReveal) {
                if (cfg.bgBlur > 0) ctx.filter = `blur(${cfg.bgBlur}px)`;
                ctx.globalAlpha = cfg.bgDim;
                ctx.drawImage(trailCanvas, 0, 0, width, height);
                ctx.filter = 'none';
                ctx.globalAlpha = 1;
            }

            // Bail out if no panels are registered yet — canvas stays solid #050505.
            // This prevents unblurred particles flashing during the brief gap between
            // route mount and panel useEffect registration.
            const panels = panelElementsRef.current;
            if (panels.size === 0) {
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            // Read getBoundingClientRect() fresh every frame directly from the DOM
            // elements — always pixel-accurate regardless of layout shifts or scroll.
            const rects = Array.from(panels).map(el => el.getBoundingClientRect());
            ctx.save();
            ctx.beginPath();
            for (const r of rects) {
                const rad = Math.min(PANEL_RADIUS, r.width / 2, r.height / 2);
                ctx.moveTo(r.left + rad, r.top);
                ctx.arcTo(r.left + r.width, r.top,            r.left + r.width, r.top + r.height, rad);
                ctx.arcTo(r.left + r.width, r.top + r.height, r.left,           r.top + r.height, rad);
                ctx.arcTo(r.left,           r.top + r.height, r.left,           r.top,            rad);
                ctx.arcTo(r.left,           r.top,            r.left + r.width, r.top,            rad);
                ctx.closePath();
            }
            ctx.clip();

            // Inside the panel clip, reset to solid dark so the blurred background
            // reveal doesn't bleed through — panels get the clear unblurred field.
            if (cfg.backgroundReveal) {
                ctx.fillStyle = '#050505';
                ctx.fillRect(0, 0, width, height);
            }

            // blur-before: blurs the trail source so primary effects operate on soft trails.
            if (cfg.blur && cfg.blurBefore && cfg.blurStrength > 0) {
                ctx.filter = `blur(${cfg.blurStrength}px)`;
                ctx.drawImage(trailCanvas, 0, 0, width, height);
                ctx.filter = 'none';
            } else {
                ctx.drawImage(trailCanvas, 0, 0, width, height);
            }

            // Bloom: single blurred screen pass — glow without white clipping.
            if (cfg.postProcess === 'bloom' && cfg.postProcessStrength > 0) {
                const s = cfg.postProcessStrength;
                ctx.filter = `blur(${(s * 0.6 + 1.5).toFixed(1)}px)`;
                ctx.globalCompositeOperation = 'screen';
                ctx.globalAlpha = 0.15 + s * 0.025;
                ctx.drawImage(trailCanvas, 0, 0, width, height);
                ctx.filter = 'none';
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
            }

            // Neon: two screen passes — tight bright inner glow + wide soft outer halo.
            if (cfg.postProcess === 'neon' && cfg.postProcessStrength > 0) {
                const s = cfg.postProcessStrength;
                ctx.globalCompositeOperation = 'screen';
                ctx.filter = `blur(${(s * 0.25 + 0.5).toFixed(1)}px)`;
                ctx.globalAlpha = 0.28 + s * 0.02;
                ctx.drawImage(trailCanvas, 0, 0, width, height);
                ctx.filter = `blur(${(s * 1.0 + 4).toFixed(1)}px)`;
                ctx.globalAlpha = 0.06 + s * 0.008;
                ctx.drawImage(trailCanvas, 0, 0, width, height);
                ctx.filter = 'none';
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
            }

            // Chromatic aberration: two hue-shifted screen passes offset in opposite X
            // directions — warm fringe left, cool fringe right.
            if (cfg.postProcess === 'chromatic' && cfg.postProcessStrength > 0) {
                const offset = cfg.postProcessStrength * 0.3;
                ctx.globalCompositeOperation = 'screen';
                ctx.globalAlpha = 0.45;
                ctx.filter = 'hue-rotate(-70deg) saturate(2)';
                ctx.drawImage(trailCanvas, -offset, 0, width, height);
                ctx.filter = 'hue-rotate(70deg) saturate(2)';
                ctx.drawImage(trailCanvas, offset, 0, width, height);
                ctx.filter = 'none';
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
            }

            // God rays: N screen-blended copies of the trail canvas, each scaled outward
            // from the screen centre using the 9-param drawImage (no save/restore needed).
            if (cfg.postProcess === 'godRays' && cfg.postProcessStrength > 0) {
                const N  = 8;
                const s  = cfg.postProcessStrength;
                const cx = width / 2;
                const cy = height / 2;
                ctx.globalCompositeOperation = 'screen';
                for (let i = 1; i <= N; i++) {
                    const scale = 1 + (i / N) * s * 0.04;
                    ctx.globalAlpha = s * 0.018 * Math.pow(0.82, i - 1);
                    ctx.drawImage(
                        trailCanvas,
                        0, 0, width, height,
                        cx * (1 - scale), cy * (1 - scale), width * scale, height * scale
                    );
                }
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1;
            }

            // Vignette: radial gradient darkens edges, keeps eye centred on the field.
            if (cfg.vignette && vignetteGradient) {
                ctx.fillStyle = vignetteGradient;
                ctx.fillRect(0, 0, width, height);
            }

            // Scanlines: 1×2 repeating tile dims every other row — subtle CRT texture.
            if (cfg.scanlines && scanlinePattern) {
                ctx.fillStyle = scanlinePattern;
                ctx.fillRect(0, 0, width, height);
            }

            ctx.restore();

            animationFrameId = requestAnimationFrame(render);
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
        render();

        return () => {
            window.removeEventListener('resize', resizeCanvas);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-0 pointer-events-none"
            style={{ display: 'block' }}
        />
    );
};

export default FlowField;
