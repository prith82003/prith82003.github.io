import React from 'react';
import { FlowConfig } from '../types.ts';

interface HomeProps {
    config: FlowConfig;
    onConfigChange: (key: keyof FlowConfig, value: number) => void;
}

const Home: React.FC<HomeProps> = ({ config, onConfigChange }) => {
    return (
        <div className="flex-1 flex flex-col justify-between p-6 md:p-12 max-w-7xl mx-auto w-full animate-fade-in">
            <div className="mt-12 md:mt-24">
                <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter text-white/90 drop-shadow-lg">
                    Creative <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500">
                        Developer
                    </span>
                </h1>
                <p className="text-white/60 mt-6 max-w-lg text-lg leading-relaxed">
                    I build interactive, highly optimized, and visually stunning web experiences. 
                    Adjust the parameters below to see how the trigonometric flow field reacts in real-time.
                </p>
            </div>

            {/* Control Panel */}
            <div className="self-end bg-black/40 backdrop-blur-xl border border-white/10 p-6 rounded-2xl w-full max-w-sm shadow-2xl mt-12">
                <h2 className="text-lg font-semibold mb-6 text-white/90 flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"></path>
                    </svg>
                    Field Parameters
                </h2>
                
                <div className="space-y-5">
                    {/* Speed Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Particle Speed</label>
                            <span>{config.speed.toFixed(1)}</span>
                        </div>
                        <input 
                            type="range" min="0.1" max="5.0" step="0.1" 
                            value={config.speed} 
                            onChange={(e) => onConfigChange('speed', parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                    </div>

                    {/* Field Drift X Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Field Drift X</label>
                            <span>{config.driftX.toFixed(1)}</span>
                        </div>
                        <input 
                            type="range" min="-5.0" max="5.0" step="0.1" 
                            value={config.driftX} 
                            onChange={(e) => onConfigChange('driftX', parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>

                    {/* Field Drift Y Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Field Drift Y</label>
                            <span>{config.driftY.toFixed(1)}</span>
                        </div>
                        <input 
                            type="range" min="-5.0" max="5.0" step="0.1" 
                            value={config.driftY} 
                            onChange={(e) => onConfigChange('driftY', parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                        />
                    </div>

                    {/* Trail Opacity Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Trail Length (Opacity)</label>
                            <span>{config.trailOpacity.toFixed(2)}</span>
                        </div>
                        <input 
                            type="range" min="0.01" max="0.3" step="0.01" 
                            value={config.trailOpacity} 
                            onChange={(e) => onConfigChange('trailOpacity', parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-purple-500"
                        />
                    </div>

                    {/* Zoom Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Field Scale (Zoom)</label>
                            <span>{config.zoom.toFixed(4)}</span>
                        </div>
                        <input 
                            type="range" min="0.0005" max="0.01" step="0.0005" 
                            value={config.zoom} 
                            onChange={(e) => onConfigChange('zoom', parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500"
                        />
                    </div>

                    {/* Lifespan Slider */}
                    <div>
                        <div className="flex justify-between text-xs font-medium mb-2 text-white/70 uppercase tracking-wider">
                            <label>Base Lifespan</label>
                            <span>{config.baseLifespan} frames</span>
                        </div>
                        <input 
                            type="range" min="10" max="400" step="10" 
                            value={config.baseLifespan} 
                            onChange={(e) => onConfigChange('baseLifespan', parseInt(e.target.value, 10))}
                            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-teal-500"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;