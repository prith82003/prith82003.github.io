import React, { useRef, useEffect } from 'react';
import { FlowConfig } from '../types.ts';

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

// ── Component ─────────────────────────────────────────────────────────────────

const FlowField: React.FC<FlowFieldProps> = ({ config }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const configRef = useRef<FlowConfig>(config);

    useEffect(() => {
        configRef.current = config;
    }, [config]);

    useEffect(() => {
        if (!canvasRef.current) return;
        // Blur is a CSS-level effect applied to the whole canvas element.
        // Bloom is handled inside the render loop via ctx.filter + screen blend.
        canvasRef.current.style.filter =
            config.postProcess === 'blur' && config.postProcessStrength > 0
                ? `blur(${config.postProcessStrength}px)`
                : 'none';
    }, [config.postProcess, config.postProcessStrength]);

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

                trailCtx.beginPath();
                trailCtx.moveTo(x, y);
                trailCtx.lineTo(x + vx * 2.5, y + vy * 2.5);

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
                trailCtx.globalAlpha  = opacity;
                trailCtx.strokeStyle  = hueColors[((Math.round(hue) % 360) + 360) % 360];
                trailCtx.stroke();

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
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(trailCanvas, 0, 0, width, height);

            // Bloom: draw the trail canvas a second time with a blur filter and
            // screen blending so bright trail edges glow without clipping to white.
            // Blur radius and intensity both scale with postProcessStrength (0–20).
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
