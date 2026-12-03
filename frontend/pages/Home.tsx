import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FlowConfig, PostProcessEffect, ColorMode } from '../types.ts';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './Home.css';
import { parseFlowConfig } from '../flowConfigJson.ts';

interface HomeProps {
    config: FlowConfig;
    onConfigChange: (key: keyof FlowConfig, value: number) => void;
    onPostProcessChange: (effect: PostProcessEffect) => void;
    onColorModeChange: (mode: ColorMode) => void;
    onToggleChange: (key: keyof FlowConfig) => void;
    onLoadConfig: (config: FlowConfig) => void;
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

// Set to true to show the field settings button and JSON controls.
const SHOW_FIELD_SETTINGS = false;

const Home: React.FC<HomeProps> = ({ config, onConfigChange, onPostProcessChange, onColorModeChange, onToggleChange, onLoadConfig }) => {
    const heroPanelRef = usePanelRegistration();
    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState(() => ({
        x: window.innerWidth - 320 - 24,
        y: 80,
    }));
    const [isDragging, setIsDragging] = useState(false);
    const dragOffset = useRef({ x: 0, y: 0 });
    const panelRef = useRef<HTMLDivElement>(null);
    const scrollIndicatorRef = useRef<HTMLAnchorElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [jsonMessage, setJsonMessage] = useState('');

    const saveSettings = () => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'flow-field-settings.json';
        link.click();
        URL.revokeObjectURL(url);
        setJsonMessage('Settings downloaded.');
    };

    const loadSettings = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const loaded = parseFlowConfig(JSON.parse(await file.text()));
            onLoadConfig(loaded);
            setJsonMessage('Settings loaded.');
        } catch (error) {
            setJsonMessage(error instanceof Error ? `Could not load settings: ${error.message}` : 'Could not load settings.');
        }
    };

    const handleDragStart = useCallback((e: React.MouseEvent) => {
        dragOffset.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };
        setIsDragging(true);
        e.preventDefault();
    }, [position]);

    useEffect(() => {
        const updateIndicator = () => {
            const indicator = scrollIndicatorRef.current;
            if (!indicator) return;
            const opacity = Math.max(0, 1 - window.scrollY / Math.max(1, window.innerHeight * 0.4));
            indicator.style.opacity = String(opacity);
            indicator.style.pointerEvents = opacity === 0 ? 'none' : '';
            indicator.tabIndex = opacity === 0 ? -1 : 0;
        };
        updateIndicator();
        window.addEventListener('scroll', updateIndicator, { passive: true });
        window.addEventListener('resize', updateIndicator);
        return () => {
            window.removeEventListener('scroll', updateIndicator);
            window.removeEventListener('resize', updateIndicator);
        };
    }, []);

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
                <h1 className="home-hero-gradient">
                    Prithviraaj <br/>
                </h1>
                <h3 className="home-hero-title"> Software Developer </h3>
                <p className="home-hero-description">
            Computer Science graduate with hands-on experience in AI engineering, intelligent automation,
            cloud infrastructure and data analytics. Passionate about leveraging emerging technologies to solve real-world problems and deliver practical, scalable solutions.
                </p>
            </div>

            <a ref={scrollIndicatorRef} className="home-scroll-indicator" href="#projects" aria-label="Scroll down to projects"
                onClick={event => {
                    const projects = document.getElementById('projects');
                    if (!projects) return;
                    event.preventDefault();
                    projects.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                }}
            >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 4v15M5 12l7 7 7-7" />
                </svg>
            </a>

            {/* Toggle button — shown when panel is closed */}
            {SHOW_FIELD_SETTINGS && !isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    title="Open field parameters"
                    className="config-toggle-btn"
                >
                    <GearIcon />
                </button>
            )}

            {/* Floating draggable panel */}
            {SHOW_FIELD_SETTINGS && isOpen && (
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
                            <div className="config-section-label">Settings JSON</div>
                            <div className="config-segment">
                                <button type="button" className="config-segment-btn" onClick={saveSettings}>Save JSON</button>
                                <button type="button" className="config-segment-btn" onClick={() => fileInputRef.current?.click()}>Load JSON</button>
                            </div>
                            <input ref={fileInputRef} type="file" accept=".json,application/json" hidden onChange={loadSettings} />
                            {jsonMessage && <p className="config-json-message" role="status">{jsonMessage}</p>}
                        </div>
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

                        <div>
                            <div className="config-slider-label-row">
                                <label htmlFor="scroll-blur">Scroll Blur</label>
                                <span>{config.scrollBlur.toFixed(1)} px</span>
                            </div>
                            <input id="scroll-blur" type="range" min="0" max="30" step="0.5"
                                value={config.scrollBlur}
                                onChange={e => onConfigChange('scrollBlur', parseFloat(e.target.value))}
                                className="config-slider-input"
                            />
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
