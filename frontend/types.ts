export type PostProcessEffect = 'none' | 'blur' | 'bloom';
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
}