export type PostProcessEffect = 'none' | 'bloom' | 'chromatic' | 'neon' | 'godRays';
export type ColorMode = 'random' | 'lifetime' | 'slider';

export interface FlowConfig {
    speed: number;
    trailOpacity: number;
    zoom: number;
    baseLifespan: number;
    driftX: number;
    driftY: number;
    postProcess: PostProcessEffect;
    postProcessStrength: number;
    colorMode: ColorMode;
    hueStart: number;
    hueEnd: number;
    hueSpread: number;
    hueSliderSpeed: number;
    vignette: boolean;
    scanlines: boolean;
    blur: boolean;
    blurStrength: number;
    blurBefore: boolean;
    scrollBlur: number;
    speedTrails: boolean;
    speedTrailSteps: number;
    backgroundReveal: boolean;
    bgBlur: number;
    bgDim: number;
}