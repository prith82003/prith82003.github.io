import React, { useState } from 'react';
import FlowField from './components/FlowField.tsx';
import Home from './pages/Home.tsx';
import Projects from './pages/Projects.tsx';
import About from './pages/About.tsx';
import WorkHistory from './pages/WorkHistory.tsx';
import { FlowConfig, PostProcessEffect, ColorMode } from './types.ts';
import { PanelMaskProvider } from './PanelMaskContext.tsx';

const App: React.FC = () => {
    // Keep the field configuration shared across the scrolling page
    const [config, setConfig] = useState<FlowConfig>({
        speed: 1.0,
        trailOpacity: 0.03,
        zoom: 0.002,
        baseLifespan: 50,
        driftX: 0,
        driftY: 0,
        postProcess: 'bloom',
        postProcessStrength: 20,
        colorMode: 'slider',
        hueStart: 200,
        hueEnd: 260,
        hueSpread: 89,
        hueSliderSpeed: 0.12,
        vignette: false,
        scanlines: false,
        blur: true,
        blurStrength: 7.5,
        blurBefore: true,
        scrollBlur: 30,
        speedTrails: false,
        speedTrailSteps: 3,
        backgroundReveal: false,
        bgBlur: 20,
        bgDim: 0.12,
    });

    const handleConfigChange = (key: keyof FlowConfig, value: number) => {
        setConfig(prev => ({ ...prev, [key]: value }));
    };

    const handlePostProcessChange = (effect: PostProcessEffect) => {
        setConfig(prev => ({ ...prev, postProcess: effect }));
    };

    const handleColorModeChange = (mode: ColorMode) => {
        setConfig(prev => ({ ...prev, colorMode: mode }));
    };

    const handleToggleChange = (key: keyof FlowConfig) => {
        setConfig(prev => ({ ...prev, [key]: !prev[key] }));
    };

    return (
        <PanelMaskProvider>
        <div className="relative min-h-screen w-full bg-brand-900 text-white font-sans selection:bg-blue-500/30">
            <FlowField config={config} />
            <main className="relative z-10 flex flex-col">
                <section id="home" className="min-h-screen" aria-label="Home">
                    <Home config={config} onConfigChange={handleConfigChange} onPostProcessChange={handlePostProcessChange} onColorModeChange={handleColorModeChange} onToggleChange={handleToggleChange} onLoadConfig={setConfig} />
                </section>
                <section id="projects" aria-label="Projects"><Projects /></section>
                <section id="about" aria-label="About"><About /></section>
                <section id="work" aria-label="Work History"><WorkHistory /></section>
            </main>
        </div>
        </PanelMaskProvider>
    );
};

export default App;