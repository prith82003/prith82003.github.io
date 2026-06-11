import React, { useState, useRef } from 'react';
import { NavLink } from 'react-router-dom';

const Navbar: React.FC = () => {
    const [hoverStyle, setHoverStyle] = useState({ left: 0, width: 0, opacity: 0 });
    const navRef = useRef<HTMLDivElement>(null);

    const links = [
        { to: "/", label: "Home" },
        { to: "/projects", label: "Projects" },
        { to: "/about", label: "About" },
        { to: "/work", label: "Work History" }
    ];

    const handleMouseEnter = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (!navRef.current) return;
        
        const target = e.currentTarget;
        const containerRect = navRef.current.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();

        setHoverStyle({
            left: targetRect.left - containerRect.left,
            width: targetRect.width,
            opacity: 1
        });
    };

    const handleMouseLeave = () => {
        setHoverStyle(prev => ({ ...prev, opacity: 0 }));
    };

    return (
        <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
            <div 
                ref={navRef}
                onMouseLeave={handleMouseLeave}
                className="relative flex items-center gap-2 p-1.5 bg-black/40 backdrop-blur-xl border border-white/10 rounded-full shadow-2xl"
            >
                {/* Sliding Ghost Pill */}
                <div 
                    className="absolute top-1.5 bottom-1.5 bg-white/10 rounded-full transition-all duration-300 ease-out pointer-events-none"
                    style={{
                        left: `${hoverStyle.left}px`,
                        width: `${hoverStyle.width}px`,
                        opacity: hoverStyle.opacity,
                    }}
                />

                {links.map(link => (
                    <NavLink 
                        key={link.to}
                        to={link.to} 
                        onMouseEnter={handleMouseEnter}
                        className={({ isActive }) =>
                            `relative z-10 px-4 py-2 rounded-full text-sm font-medium transition-colors duration-300 ${
                                isActive 
                                    ? 'bg-white/10 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' 
                                    : 'text-white/60 hover:text-white'
                            }`
                        }
                    >
                        {link.label}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
};

export default Navbar;