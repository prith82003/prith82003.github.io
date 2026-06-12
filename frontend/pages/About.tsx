import React from 'react';
import { usePanelRegistration } from '../PanelMaskContext.tsx';
import './About.css';

const About: React.FC = () => {
    const panelRef = usePanelRegistration();
    return (
        <div className="about-page">
            <div ref={panelRef} className="about-panel">

                {/* Profile Image */}
                <div className="about-profile-section">
                    <div className="about-profile-frame">
                        <div className="about-profile-overlay"></div>
                        <img
                            src="https://picsum.photos/seed/profile/800/800"
                            alt="Profile"
                            className="about-profile-image"
                        />
                    </div>
                </div>

                {/* Bio Content */}
                <div className="about-bio-section">
                    <h1 className="about-heading">About Me</h1>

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

                    <div className="about-tech-divider">
                        <h3 className="about-tech-heading">Core Technologies</h3>
                        <div className="about-tech-tags">
                            {['TypeScript', 'React', 'Three.js', 'WebGL', 'Tailwind CSS', 'Node.js', 'Python'].map(tech => (
                                <span key={tech} className="about-tech-tag">{tech}</span>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default About;
