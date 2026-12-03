import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './WorkHistory.css';

const jobs = [
    {
        role: 'Graduate, NSW Government Graduate Program',
        company: 'Premier’s Department, NSW Government',
        period: 'February 2026 – Present',
        details: [
            'Department of Customer Service, Data Platforms & Visualisation: developed a Power BI dashboard connected to a Snowflake proof of concept, and resolved support tickets for existing dashboards.',
            'DCCEEW: built a document-extraction orchestration pipeline, contributed to AI governance for Gemini Enterprise, and designed accessible digital forms in Figma.',
            'Built Copilot Studio chatbots, including a public-facing EnergyCo chatbot, and assisted with Google Cloud infrastructure and API integrations.',
            'Maintained project documentation and reusable Python tooling, and coordinated and emceed a directorate-wide meeting.'
        ]
    },
    {
        role: 'IT Director',
        company: 'UNSW FinTech',
        period: 'January 2025 – November 2025',
        details: [
            'Automated Algothon submission downloads and grading with Python and Google Cloud APIs, and supported participants through Discord.',
            'Maintained the society’s website, email and domains; built internal tools with JavaScript, SQL and Python; and collaborated with co-directors and subcommittee members.'
        ]
    },
    {
        role: 'AI Automation Engineer',
        company: 'JobGen',
        period: 'June 2025 – September 2025',
        details: [
            'Built an autonomous job application agent using Python, Playwright and Claude-3 to streamline applications across Seek and Workday.',
            'Integrated the JobGen API, batched applications by user preferences, designed fallback logic for complex forms, and deployed using Docker, Cloud Run and Cloud Scheduler.'
        ]
    },
    {
        role: 'Tutor',
        company: 'Pre Uni New College / CS Education',
        period: 'March 2023 – January 2026',
        details: [
            'Delivered weekly lessons across core subjects, explained complex concepts to students with varying abilities, and managed classroom engagement.'
        ]
    }
];

type Job = typeof jobs[number];

const JobCard: React.FC<{ job: Job }> = ({ job }) => {
    const cardRef = usePanelRegistration();
    return (
        <div className="work-item">
            <div className="work-dot" />
            <article ref={cardRef} className="work-card">
                <div className="work-card-header">
                    <div><h3 className="work-role">{job.role}</h3><h4 className="work-company">{job.company}</h4></div>
                    <span className="work-period-badge">{job.period}</span>
                </div>
                <ul className="work-description work-details">
                    {job.details.map(detail => <li key={detail}>{detail}</li>)}
                </ul>
            </article>
        </div>
    );
};

const WorkHistory: React.FC = () => (
    <div className="work-page">
        <h2 className="work-heading">Work History</h2>
        <div className="work-timeline">{jobs.map(job => <JobCard key={job.company} job={job} />)}</div>
    </div>
);

export default WorkHistory;
