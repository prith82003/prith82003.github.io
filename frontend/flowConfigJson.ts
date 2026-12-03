import type { FlowConfig } from './types.ts';

// Accept only complete settings files with values the controls can represent.
export function parseFlowConfig(value: unknown): FlowConfig {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('Expected a JSON settings object.');
    }
    const input = value as Record<string, unknown>;
    const ranges = {
        speed: [0.1, 5], trailOpacity: [0.01, 0.3], zoom: [0.0005, 0.01],
        baseLifespan: [10, 400], driftX: [-5, 5], driftY: [-5, 5],
        postProcessStrength: [0, 20], hueStart: [0, 359], hueEnd: [0, 359],
        hueSpread: [1, 360], hueSliderSpeed: [0.01, 2], blurStrength: [0.5, 20],
        scrollBlur: [0, 30], speedTrailSteps: [2, 8], bgBlur: [0, 100], bgDim: [0.01, 1],
    } as const;
    for (const [key, [min, max]] of Object.entries(ranges)) {
        const number = input[key];
        if (typeof number !== 'number' || !Number.isFinite(number) || number < min || number > max) {
            throw new Error(`${key} must be between ${min} and ${max}.`);
        }
    }
    for (const key of ['baseLifespan', 'hueStart', 'hueEnd', 'hueSpread', 'speedTrailSteps']) {
        if (!Number.isInteger(input[key])) throw new Error(`${key} must be a whole number.`);
    }
    for (const key of ['vignette', 'scanlines', 'blur', 'blurBefore', 'speedTrails', 'backgroundReveal']) {
        if (typeof input[key] !== 'boolean') throw new Error(`${key} must be true or false.`);
    }
    if (!['none', 'bloom', 'chromatic', 'neon', 'godRays'].includes(input.postProcess as string)) {
        throw new Error('Invalid postProcess value.');
    }
    if (!['random', 'lifetime', 'slider'].includes(input.colorMode as string)) {
        throw new Error('Invalid colorMode value.');
    }
    // Copy known fields only, ignoring unrecognized properties in the file.
    const keys = [...Object.keys(ranges), 'vignette', 'scanlines', 'blur', 'blurBefore', 'speedTrails', 'backgroundReveal', 'postProcess', 'colorMode'];
    return Object.fromEntries(keys.map(key => [key, input[key]])) as unknown as FlowConfig;
}
