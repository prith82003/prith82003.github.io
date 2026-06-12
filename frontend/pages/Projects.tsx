import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './Projects.css';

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

type Project = typeof projects[0];

const ProjectCard: React.FC<{ project: Project }> = ({ project }) => {
    const cardRef = usePanelRegistration();
    return (
        <div ref={cardRef} className="project-card">
            <div className="project-card-image-wrapper">
                <img
                    src={project.image}
                    alt={project.title}
                    className="project-card-image"
                />
            </div>
            <div className="project-card-body">
                <h3 className="project-card-title">{project.title}</h3>
                <p className="project-card-description">{project.description}</p>
                <div className="project-card-tags">
                    {project.tags.map(tag => (
                        <span key={tag} className="project-tag">{tag}</span>
                    ))}
                </div>
            </div>
        </div>
    );
};

const Projects: React.FC = () => {
    return (
        <div className="projects-page">
            <div className="projects-header">
                <h1 className="projects-heading">Selected Projects</h1>
                <p className="projects-subtitle">
                    A collection of my recent work focusing on performance, interactivity, and cutting-edge web technologies.
                </p>
            </div>
            <div className="projects-grid">
                {projects.map(project => <ProjectCard key={project.id} project={project} />)}
            </div>
        </div>
    );
};

export default Projects;
