import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './Projects.css';

const projects = [
    {
        title: 'Enterprise Document Automation',
        context: 'DCCEEW · NSW Government',
        description: 'Built a Python orchestration pipeline for large-scale extraction across approximately 2,000 SharePoint Word documents, combining Power Automate and Copilot Studio with concurrent processing, checkpointing and error isolation.',
        tags: ['Python', 'Power Automate', 'Copilot Studio', 'SharePoint']
    },
    {
        title: 'Data Dashboard & Snowflake Proof of Concept',
        context: 'Department of Customer Service · NSW Government',
        description: 'Developed a Power BI dashboard connected to a Snowflake proof-of-concept database, creating views and synthetic data to support the dashboard.',
        tags: ['Power BI', 'Snowflake', 'Data Visualisation']
    },
    {
        title: 'Autonomous Job Application Agent',
        context: 'JobGen',
        description: 'Built an AI agent to streamline applications across Seek and Workday, integrating the JobGen API and deploying the system on Google Cloud with Docker.',
        tags: ['Python', 'Playwright', 'Claude', 'Google Cloud', 'Docker']
    },
    {
        title: 'Algothon Submission Automation',
        context: 'UNSW FinTech',
        description: 'Automated submission downloads and grading for the society’s flagship trading competition using Python and Google Cloud APIs.',
        tags: ['Python', 'Google Cloud', 'Automation']
    }
];

type Project = typeof projects[number];

const ProjectCard: React.FC<{ project: Project }> = ({ project }) => {
    const cardRef = usePanelRegistration();
    return (
        <article ref={cardRef} className="project-card">
            <div className="project-card-body">
                <p className="project-card-context">{project.context}</p>
                <h3 className="project-card-title">{project.title}</h3>
                <p className="project-card-description">{project.description}</p>
                <div className="project-card-tags">
                    {project.tags.map(tag => <span key={tag} className="project-tag">{tag}</span>)}
                </div>
            </div>
        </article>
    );
};

const Projects: React.FC = () => (
    <div className="projects-page">
        <div className="projects-header">
            <h2 className="projects-heading">Selected Projects</h2>
            <p className="projects-subtitle">Selected work across automation, AI and data platforms.</p>
        </div>
        <div className="projects-grid">
            {projects.map(project => <ProjectCard key={project.title} project={project} />)}
        </div>
    </div>
);

export default Projects;
