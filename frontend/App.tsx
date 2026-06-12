import React, { useState } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import FlowField from './components/FlowField.tsx';
import Navbar from './components/Navbar.tsx';
import Home from './pages/Home.tsx';
import Projects from './pages/Projects.tsx';
import About from './pages/About.tsx';
import WorkHistory from './pages/WorkHistory.tsx';
import { FlowConfig, PostProcessEffect, ColorMode } from './types.ts';
import { PanelMaskProvider } from './PanelMaskContext.tsx';

const App: React.FC = () => {
    // Lift state up so the flow field configuration persists across route changes
    const [config, setConfig] = useState<FlowConfig>({
        speed: 1.2,
        trailOpacity: 0.05,
        zoom: 0.002,
        baseLifespan: 50,
        driftX: 0,
        driftY: 0,
        postProcess: 'none',
        postProcessStrength: 8,
        colorMode: 'random',
        hueStart: 200,
        hueEnd: 260,
        hueSpread: 60,
        hueSliderSpeed: 0.1,
        vignette: false,
        scanlines: false,
        blur: false,
        blurStrength: 8,
        blurBefore: true,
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
        <HashRouter>
            <div className="relative min-h-screen w-full bg-brand-900 text-white font-sans selection:bg-blue-500/30">
                {/* The Flow Field Canvas Background - Persistent across routes */}
                <FlowField config={config} />
                
                {/* Navigation Bar */}
                <Navbar />
                
                {/* Main Content Area */}
                <main className="relative z-10 min-h-screen flex flex-col">
                    <Routes>
                        <Route
                            path="/"
                            element={<Home config={config} onConfigChange={handleConfigChange} onPostProcessChange={handlePostProcessChange} onColorModeChange={handleColorModeChange} onToggleChange={handleToggleChange} />}
                        />
                        <Route path="/projects" element={<Projects />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/work" element={<WorkHistory />} />
                    </Routes>
                </main>
            </div>
        </HashRouter>
        </PanelMaskProvider>
    );
};

export default App;