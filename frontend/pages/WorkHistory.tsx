import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './WorkHistory.css';

const jobs = [
    {
        id: 1,
        role: 'Senior Creative Developer',
        company: 'Studio Nexus',
        period: '2021 - Present',
        description: 'Leading a team of developers to create award-winning interactive web experiences for global brands. Architected custom WebGL rendering pipelines and optimized React applications for maximum performance.'
    },
    {
        id: 2,
        role: 'Frontend Engineer',
        company: 'TechFlow Inc.',
        period: '2018 - 2021',
        description: 'Developed and maintained complex single-page applications used by millions of users. Implemented robust state management solutions and improved overall application load times by 40%.'
    },
    {
        id: 3,
        role: 'UI/UX Developer',
        company: 'Creative Solutions',
        period: '2015 - 2018',
        description: 'Bridged the gap between design and engineering. Created interactive prototypes, built reusable component libraries, and ensured accessibility standards were met across all projects.'
    }
];

type Job = typeof jobs[0];

const JobCard: React.FC<{ job: Job }> = ({ job }) => {
    const cardRef = usePanelRegistration();
    return (
        <div className="work-item">
            <div className="work-dot" />
            <div ref={cardRef} className="work-card">
                <div className="work-card-header">
                    <div>
                        <h3 className="work-role">{job.role}</h3>
                        <h4 className="work-company">{job.company}</h4>
                    </div>
                    <span className="work-period-badge">{job.period}</span>
                </div>
                <p className="work-description">{job.description}</p>
            </div>
        </div>
    );
};

const WorkHistory: React.FC = () => {
    return (
        <div className="work-page">
            <h1 className="work-heading">Work History</h1>
            <div className="work-timeline">
                {jobs.map(job => <JobCard key={job.id} job={job} />)}
            </div>
        </div>
    );
};

export default WorkHistory;
