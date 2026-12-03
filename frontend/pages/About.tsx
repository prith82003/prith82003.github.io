import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './About.css';
import resumeUrl from '../static/resume.pdf?url';

const technologies = ['C', 'C#', 'C++', 'Python', 'Java', 'JavaScript', 'SQL', 'Next.js', 'React', 'React Hook Form', 'Zod', 'Tailwind CSS', 'Google Cloud', 'REST APIs', 'Appwrite', 'Plaid', 'Git', 'Docker', 'Power BI', 'Snowflake'];

const About: React.FC = () => {
    const panelRef = usePanelRegistration();
    return (
        <div className="about-page">
            <div ref={panelRef} className="about-panel">
                <div className="about-bio-section">
                    <h2 className="about-heading">About Me</h2>
                    <p>I'm Prithviraaj Paramasivam Balachandar, a Sydney-based Computer Science graduate from UNSW and a graduate in the NSW Government Graduate Program.</p>
                    <p>My work spans AI automation, cloud infrastructure, data platforms and full-stack development. In government, I've contributed to automation, AI governance, accessible digital design and data visualisation.</p>
                    <div className="about-tech-divider">
                        <h3 className="about-tech-heading">Education</h3>
                        <p>Bachelor of Science, Computer Science<br />University of New South Wales</p>
                    </div>
                    <div className="about-tech-divider">
                        <h3 className="about-tech-heading">Award</h3>
                        <p>ForgeHACK 2024 Foundation Award, awarded by Atlassian.</p>
                    </div>
                    <div className="about-tech-divider">
                        <h3 className="about-tech-heading">Skills & Technologies</h3>
                        <div className="about-tech-tags">
                            {technologies.map(tech => <span key={tech} className="about-tech-tag">{tech}</span>)}
                        </div>
                    </div>
                    <div className="about-links">
                        <a href="https://github.com/prith82003">GitHub</a>
                        <a href="https://www.linkedin.com/in/Prithviraaj">LinkedIn</a>
                        <a href="mailto:prithvi82003@gmail.com">Email</a>
                        <a href={resumeUrl} download="Prithviraaj-Resume.pdf">Download résumé</a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default About;
