import React from 'react';

const projects = [
    {
        id: 1,
        title: 'Quantum Renderer',
        description: 'A WebGL-based rendering engine capable of simulating quantum wave functions in real-time.',
        image: 'https://picsum.photos/seed/proj1/600/400',
        tags: ['WebGL', 'TypeScript', 'Physics']
    },
    {
        id: 2,
        title: 'Neural Interface UI',
        description: 'Experimental user interface designed for high-bandwidth brain-computer interfaces.',
        image: 'https://picsum.photos/seed/proj2/600/400',
        tags: ['React', 'Framer Motion', 'UX']
    },
    {
        id: 3,
        title: 'Echo Protocol',
        description: 'Decentralized, end-to-end encrypted messaging platform with zero-knowledge proofs.',
        image: 'https://picsum.photos/seed/proj3/600/400',
        tags: ['Cryptography', 'Node.js', 'WebRTC']
    },
    {
        id: 4,
        title: 'Stellar Cartography',
        description: 'Interactive 3D map of the local stellar neighborhood using data from the Gaia mission.',
        image: 'https://picsum.photos/seed/proj4/600/400',
        tags: ['Three.js', 'Data Viz', 'API']
    }
];

const Projects: React.FC = () => {
    return (
        <div className="max-w-7xl mx-auto w-full p-6 md:p-12 mt-24 animate-fade-in">
            <div className="mb-12">
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">Selected Projects</h1>
                <p className="text-white/60 text-lg max-w-2xl">
                    A collection of my recent work focusing on performance, interactivity, and cutting-edge web technologies.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {projects.map((project) => (
                    <div 
                        key={project.id} 
                        className="group relative bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden hover:border-white/30 transition-all duration-500"
                    >
                        <div className="aspect-video overflow-hidden">
                            <img 
                                src={project.image} 
                                alt={project.title} 
                                className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700"
                            />
                        </div>
                        <div className="p-6">
                            <h3 className="text-2xl font-semibold text-white mb-2">{project.title}</h3>
                            <p className="text-white/60 mb-6 line-clamp-2">{project.description}</p>
                            <div className="flex flex-wrap gap-2">
                                {project.tags.map(tag => (
                                    <span key={tag} className="px-3 py-1 text-xs font-medium text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-full">
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Projects;