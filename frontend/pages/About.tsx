import React from 'react';

const About: React.FC = () => {
    return (
        <div className="max-w-5xl mx-auto w-full p-6 md:p-12 mt-24 animate-fade-in">
            <div className="flex flex-col md:flex-row gap-12 items-center md:items-start">
                
                {/* Profile Image */}
                <div className="w-full md:w-1/3 shrink-0">
                    <div className="relative aspect-square rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
                        <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-purple-500/20 mix-blend-overlay z-10"></div>
                        <img 
                            src="https://picsum.photos/seed/profile/800/800" 
                            alt="Profile" 
                            className="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-700"
                        />
                    </div>
                </div>

                {/* Bio Content */}
                <div className="w-full md:w-2/3 space-y-6 text-lg text-white/70 leading-relaxed">
                    <h1 className="text-4xl md:text-5xl font-bold text-white mb-8">About Me</h1>
                    
                    <p>
                        Hello! I'm a creative developer with a passion for bridging the gap between design and engineering. 
                        I specialize in building highly interactive, performant, and visually engaging web applications.
                    </p>
                    
                    <p>
                        My journey started with a fascination for generative art and creative coding. I love exploring how 
                        mathematics, physics, and code can come together to create organic, fluid experiences—much like the 
                        flow field running in the background of this site.
                    </p>

                    <p>
                        When I'm not writing code, you can usually find me exploring new rendering techniques, contributing 
                        to open-source projects, or trying to brew the perfect cup of coffee.
                    </p>

                    <div className="pt-8 border-t border-white/10 mt-8">
                        <h3 className="text-xl font-semibold text-white mb-4">Core Technologies</h3>
                        <div className="flex flex-wrap gap-3">
                            {['TypeScript', 'React', 'Three.js', 'WebGL', 'Tailwind CSS', 'Node.js', 'Python'].map(tech => (
                                <span key={tech} className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white/90">
                                    {tech}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default About;