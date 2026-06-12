import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FlowConfig, PostProcessEffect, ColorMode } from '../types.ts';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './Home.css';

interface HomeProps {
    config: FlowConfig;
    onConfigChange: (key: keyof FlowConfig, value: number) => void;
    onPostProcessChange: (effect: PostProcessEffect) => void;
    onColorModeChange: (mode: ColorMode) => void;
    onToggleChange: (key: keyof FlowConfig) => void;
}

const GearIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z"/>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
    </svg>
);

const GripIcon = () => (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16" style={{ color: 'rgba(255,255,255,0.3)' }}>
        <circle cx="5" cy="4"  r="1.2"/><circle cx="5" cy="8"  r="1.2"/><circle cx="5" cy="12" r="1.2"/>
        <circle cx="11" cy="4" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="11" cy="12" r="1.2"/>
    </svg>
);

const SlidersIcon = () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" style={{ color: '#60a5fa' }}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/>
    </svg>
);

const Home: React.FC<HomeProps> = ({ config, onConfigChange, onPostProcessChange, onColorModeChange, onToggleChange }) => {
    const heroPanelRef = usePanelRegistration();
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState(() => ({
        x: window.innerWidth - 320 - 24,
        y: 80,
    }));
    const [isDragging, setIsDragging] = useState(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const panelRef = useRef<HTMLDivElement>(null);

    const handleDragStart = useCallback((e: React.MouseEvent) => {
        dragOffset.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };
        setIsDragging(true);
        e.preventDefault();
    }, [position]);

    useEffect(() => {
        if (!isDragging) return;

        const onMove = (e: MouseEvent) => {
            const pw = panelRef.current?.offsetWidth  ?? 320;
            const ph = panelRef.current?.offsetHeight ?? 400;
            setPosition({
                x: Math.max(0, Math.min(window.innerWidth  - pw, e.clientX - dragOffset.current.x)),
                y: Math.max(0, Math.min(window.innerHeight - ph, e.clientY - dragOffset.current.y)),
            });
        };

        const onUp = () => setIsDragging(false);

        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
    }, [isDragging]);

    return (
        <div className="home-page">
            {/* Hero */}
            <div ref={heroPanelRef} className="home-hero-panel">
                <h1 className="home-hero-title">
                    Creative <br/>
                    <span className="home-hero-gradient">Developer</span>
                </h1>
                <p className="home-hero-description">
                    I build interactive, highly optimized, and visually stunning web experiences.
                    Adjust the parameters below to see how the trigonometric flow field reacts in real-time.
                </p>
            </div>

            {/* Toggle button — shown when panel is closed */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    title="Open field parameters"
                    className="config-toggle-btn"
                >
                    <GearIcon />
                </button>
            )}

            {/* Floating draggable panel */}
            {isOpen && (
                <div
                    ref={panelRef}
                    className="config-panel"
                    style={{ left: position.x, top: position.y }}
                >
                    {/* Drag handle */}
                    <div
                        className={`config-panel-handle${isDragging ? ' config-panel-handle--grabbing' : ''}`}
                        onMouseDown={handleDragStart}
                    >
                        <GripIcon />
                        <span className="config-panel-title">
                            <SlidersIcon />
                            Field Parameters
                        </span>
                        <button
                            onMouseDown={e => e.stopPropagation()}
                            onClick={() => setIsOpen(false)}
                            className="config-panel-close-btn"
                            title="Close"
                        >
                            ✕
                        </button>
                    </div>

                    {/* Sliders */}
                    <div className="config-panel-body">
                        <div>
                            <div className="config-slider-label-row">
                                <label>Particle Speed</label>
                                <span>{config.speed.toFixed(1)}</span>
                            </div>
                            <input type="range" min="0.1" max="5.0" step="0.1"
                                value={config.speed}
                                onChange={e => onConfigChange('speed', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
                        </div>

                        <div>
                            <div className="config-slider-label-row">
                                <label>Field Drift X</label>
                                <span>{config.driftX.toFixed(1)}</span>
                            </div>
                            <input type="range" min="-5.0" max="5.0" step="0.1"
                                value={config.driftX}
                                onChange={e => onConfigChange('driftX', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
                        </div>

                        <div>
                            <div className="config-slider-label-row">
                                <label>Field Drift Y</label>
                                <span>{config.driftY.toFixed(1)}</span>
                            </div>
                            <input type="range" min="-5.0" max="5.0" step="0.1"
                                value={config.driftY}
                                onChange={e => onConfigChange('driftY', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
                        </div>

                        <div>
                            <div className="config-slider-label-row">
                                <label>Trail Length (Opacity)</label>
                                <span>{config.trailOpacity.toFixed(2)}</span>
                            </div>
                            <input type="range" min="0.01" max="0.3" step="0.01"
                                value={config.trailOpacity}
                                onChange={e => onConfigChange('trailOpacity', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
                        </div>

                        <div>
                            <div className="config-slider-label-row">
                                <label>Field Scale (Zoom)</label>
                                <span>{config.zoom.toFixed(4)}</span>
                            </div>
                            <input type="range" min="0.0005" max="0.01" step="0.0005"
                                value={config.zoom}
                                onChange={e => onConfigChange('zoom', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
                        </div>

                        <div>
                            <div className="config-slider-label-row">
                                <label>Base Lifespan</label>
                                <span>{config.baseLifespan} frames</span>
                            </div>
                            <input type="range" min="10" max="400" step="10"
                                value={config.baseLifespan}
                                onChange={e => onConfigChange('baseLifespan', parseInt(e.target.value, 10))}
                                className="config-slider-input"
                            />
                        </div>

                        {/* ── Particle Colour ───────────────────────── */}
                        <div>
                            <div className="config-section-label">Particle Colour</div>
                            <div className="config-segment config-segment--spaced">
                                {(['random', 'lifetime', 'slider'] as const).map(mode => (
                                    <button
                                        key={mode}
                                        onMouseDown={e => e.stopPropagation()}
                                        onClick={() => onColorModeChange(mode)}
                                        className={`config-segment-btn${config.colorMode === mode ? ' config-segment-btn--active' : ''}`}
                                    >
                                        {mode}
                                    </button>
                                ))}
                            </div>
                            {config.colorMode === 'slider' ? (
                                <div className="config-slider-group">
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Hue Spread</label>
                                            <span>{config.hueSpread}°</span>
                                        </div>
                                        <input type="range" min="1" max="360" step="1"
                                            value={config.hueSpread}
                                            onChange={e => onConfigChange('hueSpread', parseInt(e.target.value, 10))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Slide Speed</label>
                                            <span>{config.hueSliderSpeed.toFixed(2)}°/f</span>
                                        </div>
                                        <input type="range" min="0.01" max="2" step="0.01"
                                            value={config.hueSliderSpeed}
                                            onChange={e => onConfigChange('hueSliderSpeed', parseFloat(e.target.value))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div className="config-slider-group">
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>{config.colorMode === 'lifetime' ? 'Birth Hue' : 'Hue Start'}</label>
                                            <span className="config-hue-value">
                                                {config.hueStart}°
                                                <span className="config-hue-swatch" style={{ backgroundColor: `hsl(${config.hueStart},80%,60%)` }} />
                                            </span>
                                        </div>
                                        <input type="range" min="0" max="359" step="1"
                                            value={config.hueStart}
                                            onChange={e => onConfigChange('hueStart', parseInt(e.target.value, 10))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>{config.colorMode === 'lifetime' ? 'Death Hue' : 'Hue End'}</label>
                                            <span className="config-hue-value">
                                                {config.hueEnd}°
                                                <span className="config-hue-swatch" style={{ backgroundColor: `hsl(${config.hueEnd},80%,60%)` }} />
                                            </span>
                                        </div>
                                        <input type="range" min="0" max="359" step="1"
                                            value={config.hueEnd}
                                            onChange={e => onConfigChange('hueEnd', parseInt(e.target.value, 10))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Post-Processing ───────────────────────── */}
                        <div>
                            <div className="config-section-label">Post-Processing</div>
                            <div className="config-segment config-segment--spaced">
                                {(['none', 'bloom', 'neon', 'chromatic', 'godRays'] as const).map(effect => (
                                    <button
                                        key={effect}
                                        onMouseDown={e => e.stopPropagation()}
                                        onClick={() => onPostProcessChange(effect)}
                                        className={`config-segment-btn${config.postProcess === effect ? ' config-segment-btn--active' : ''}`}
                                    >
                                        {effect}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* ── Overlays ──────────────────────────────── */}
                        <div>
                            <div className="config-section-label">Overlays</div>
                            <div className="config-segment config-segment--spaced">
                                {(['vignette', 'scanlines'] as const).map(key => (
                                    <button
                                        key={key}
                                        onMouseDown={e => e.stopPropagation()}
                                        onClick={() => onToggleChange(key)}
                                        className={`config-segment-btn${config[key] ? ' config-segment-btn--active' : ''}`}
                                    >
                                        {key}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* ── Blur ──────────────────────────────────── */}
                        <div>
                            <div className="config-section-label">Blur</div>
                            <div className="config-segment config-segment--spaced">
                                <button
                                    onMouseDown={e => e.stopPropagation()}
                                    onClick={() => onToggleChange('blur')}
                                    className={`config-segment-btn${config.blur ? ' config-segment-btn--active' : ''}`}
                                >
                                    blur
                                </button>
                            </div>
                            {config.blur && (
                                <div className="config-slider-group">
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Strength</label>
                                            <span>{config.blurStrength.toFixed(1)} px</span>
                                        </div>
                                        <input type="range" min="0.5" max="20" step="0.5"
                                            value={config.blurStrength}
                                            onChange={e => onConfigChange('blurStrength', parseFloat(e.target.value))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Apply</label>
                                        </div>
                                        <div className="config-segment config-segment--spaced">
                                            {(['before', 'after'] as const).map(order => (
                                                <button
                                                    key={order}
                                                    onMouseDown={e => e.stopPropagation()}
                                                    onClick={() => {
                                                        if ((order === 'before') !== config.blurBefore) {
                                                            onToggleChange('blurBefore');
                                                        }
                                                    }}
                                                    className={`config-segment-btn${(order === 'before') === config.blurBefore ? ' config-segment-btn--active' : ''}`}
                                                >
                                                    {order}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Background Reveal ─────────────────────── */}
                        <div>
                            <div className="config-section-label">Background Reveal</div>
                            <div className="config-segment config-segment--spaced">
                                <button
                                    onMouseDown={e => e.stopPropagation()}
                                    onClick={() => onToggleChange('backgroundReveal')}
                                    className={`config-segment-btn${config.backgroundReveal ? ' config-segment-btn--active' : ''}`}
                                >
                                    reveal
                                </button>
                            </div>
                            {config.backgroundReveal && (
                                <div className="config-slider-group">
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Background Blur</label>
                                            <span>{config.bgBlur.toFixed(0)} px</span>
                                        </div>
                                        <input type="range" min="0" max="100" step="1"
                                            value={config.bgBlur}
                                            onChange={e => onConfigChange('bgBlur', parseFloat(e.target.value))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Background Dim</label>
                                            <span>{(config.bgDim * 100).toFixed(0)}%</span>
                                        </div>
                                        <input type="range" min="0.01" max="1" step="0.01"
                                            value={config.bgDim}
                                            onChange={e => onConfigChange('bgDim', parseFloat(e.target.value))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ── Speed Trails ──────────────────────────── */}
                        <div>
                            <div className="config-section-label">Speed Trails</div>
                            <div className="config-segment config-segment--spaced">
                                <button
                                    onMouseDown={e => e.stopPropagation()}
                                    onClick={() => onToggleChange('speedTrails')}
                                    className={`config-segment-btn${config.speedTrails ? ' config-segment-btn--active' : ''}`}
                                >
                                    speed trails
                                </button>
                            </div>
                            {config.speedTrails && (
                                <div className="config-slider-group">
                                    <div>
                                        <div className="config-slider-label-row">
                                            <label>Steps</label>
                                            <span>{config.speedTrailSteps}</span>
                                        </div>
                                        <input type="range" min="2" max="8" step="1"
                                            value={config.speedTrailSteps}
                                            onChange={e => onConfigChange('speedTrailSteps', parseInt(e.target.value, 10))}
                                            className="config-slider-input"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {config.postProcess !== 'none' && (
                            <div>
                                <div className="config-slider-label-row">
                                    <label>Strength</label>
                                    <span>{config.postProcessStrength.toFixed(1)}</span>
                                </div>
                                <input type="range" min="0" max="20" step="0.5"
                                    value={config.postProcessStrength}
                                    onChange={e => onConfigChange('postProcessStrength', parseFloat(e.target.value))}
                                    className="config-slider-input"
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Home;
