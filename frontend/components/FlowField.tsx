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
        const canvas = canvasRef.current;
        if (!canvas) return;

        // alpha:false → fully opaque canvas; no transparency compositing against the page
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        let animationFrameId: number;

        const FIELD_PERIOD = Math.PI * 2000;
        const PI           = Math.PI;

        const positions = new Float32Array(PARTICLE_COUNT * 2);
        const hues      = new Float32Array(PARTICLE_COUNT);
        const ages      = new Float32Array(PARTICLE_COUNT);
        const lifespans = new Float32Array(PARTICLE_COUNT);

        let width        = window.innerWidth;
        let height       = window.innerHeight;
        let time         = 0;
        let fieldOffsetX = 0;
        let fieldOffsetY = 0;

        const resetParticle = (i: number) => {
            positions[i * 2]     = Math.random() * width;
            positions[i * 2 + 1] = Math.random() * height;
            ages[i]      = 0;
            lifespans[i] = configRef.current.baseLifespan + Math.random() * 200;
            hues[i]      = 200 + Math.random() * 60;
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
            // setTransform resets any prior scale — avoids compounding on repeated resizes
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            canvas.style.width  = `${width}px`;
            canvas.style.height = `${height}px`;

            // Seed canvas with the exact background colour so the first fade
            // fill starts from the right baseline
            ctx.fillStyle = '#050505';
            ctx.fillRect(0, 0, width, height);

            initParticles();
        };

        const render = () => {
            if (width === 0 || height === 0) {
                animationFrameId = requestAnimationFrame(render);
                return;
            }

            const cfg = configRef.current;

            // Fade existing trails towards the background colour.
            //
            // source-over with rgba(background, trailOpacity) blends every pixel as:
            //   new = rgb(5,5,5) × trailOpacity + old × (1 − trailOpacity)
            // This converges to exactly #050505 regardless of opacity setting.
            //
            // The previous destination-out approach used exponential alpha decay
            // (alpha → alpha × (1−t) each frame), which only asymptotically approaches
            // zero and left residual colored alpha that composited to a grey tint,
            // especially visible at low trailOpacity values.
            ctx.globalAlpha = 1;
            ctx.fillStyle   = `rgba(5, 5, 5, ${cfg.trailOpacity})`;
            ctx.fillRect(0, 0, width, height);

            ctx.lineWidth = 1.5;

            time += 1;
            fieldOffsetX = (fieldOffsetX + cfg.driftX) % FIELD_PERIOD;
            fieldOffsetY = (fieldOffsetY + cfg.driftY) % FIELD_PERIOD;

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

                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + vx * 2.5, y + vy * 2.5);

                // Change 3: sin(T + i) = sinT·cosI[i] + cosT·sinI[i]
                const dynamicHue = hues[i] + (sinT * cosI[i] + cosT * sinI[i]) * 15;
                ctx.globalAlpha  = opacity;
                ctx.strokeStyle  = hueColors[((Math.round(dynamicHue) % 360) + 360) % 360];
                ctx.stroke();

                let newX = x + vx;
                let newY = y + vy;
                if (newX < 0)      newX = width;
                if (newX > width)  newX = 0;
                if (newY < 0)      newY = height;
                if (newY > height) newY = 0;
                positions[i * 2]     = newX;
                positions[i * 2 + 1] = newY;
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
