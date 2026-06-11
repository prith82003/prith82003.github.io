import React from 'react';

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

const WorkHistory: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto w-full p-6 md:p-12 mt-24 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-12 text-center">Work History</h1>

            <div className="relative border-l border-white/20 ml-4 md:ml-0">
                {jobs.map((job, index) => (
                    <div key={job.id} className="mb-12 ml-8 md:ml-12 relative">
                        {/* Timeline Dot */}
                        <div className="absolute -left-[41px] md:-left-[57px] top-1.5 w-5 h-5 bg-brand-900 border-2 border-blue-400 rounded-full shadow-[0_0_10px_rgba(96,165,250,0.5)]"></div>
                        
                        <div className="bg-black/40 backdrop-blur-md border border-white/10 p-6 md:p-8 rounded-2xl hover:bg-white/5 transition-colors duration-300">
                            <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-2">
                                <div>
                                    <h3 className="text-2xl font-bold text-white">{job.role}</h3>
                                    <h4 className="text-lg text-blue-400 font-medium">{job.company}</h4>
                                </div>
                                <span className="inline-block px-3 py-1 bg-white/10 rounded-full text-sm text-white/80 whitespace-nowrap self-start md:self-auto">
                                    {job.period}
                                </span>
                            </div>
                            <p className="text-white/60 leading-relaxed">
                                {job.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default WorkHistory;