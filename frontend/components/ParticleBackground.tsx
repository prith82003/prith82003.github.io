import React, { useRef, useEffect } from 'react';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    baseRadius: number;
    color: string;
}

interface MousePosition {
    x: number | null;
    y: number | null;
    radius: number;
}

const ParticleBackground: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d', { alpha: false }); // Optimize by disabling alpha on the base context if possible, though we use rgba for drawing. We'll keep it standard for blending.
        if (!ctx) return;

        let animationFrameId: number;
        let particles: Particle[] = [];
        
        // Configuration
        const PARTICLE_COUNT = Math.min(window.innerWidth / 10, 150); // Responsive count
        const CONNECTION_DISTANCE = 120;
        const MOUSE_INTERACTION_RADIUS = 150;
        const PARTICLE_SPEED = 0.5;
        const TWO_PI = Math.PI * 2;

        const mouse: MousePosition = {
            x: null,
            y: null,
            radius: MOUSE_INTERACTION_RADIUS
        };

        // Colors for particles to give a subtle depth/variety
        const colors = [
            'rgba(59, 130, 246, 0.8)', // Blue
            'rgba(147, 197, 253, 0.6)', // Light Blue
            'rgba(255, 255, 255, 0.4)'  // White-ish
        ];

        const resizeCanvas = () => {
            // Handle high DPI displays for crisp rendering
            const dpr = window.devicePixelRatio || 1;
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            
            // Scale context to match DPR
            ctx.scale(dpr, dpr);
            
            // CSS size
            canvas.style.width = `${window.innerWidth}px`;
            canvas.style.height = `${window.innerHeight}px`;
            
            initParticles();
        };

        const initParticles = () => {
            particles = [];
            const w = window.innerWidth;
            const h = window.innerHeight;
            
            for (let i = 0; i < PARTICLE_COUNT; i++) {
                const radius = Math.random() * 2 + 1;
                particles.push({
                    x: Math.random() * w,
                    y: Math.random() * h,
                    vx: (Math.random() - 0.5) * PARTICLE_SPEED,
                    vy: (Math.random() - 0.5) * PARTICLE_SPEED,
                    radius: radius,
                    baseRadius: radius,
                    color: colors[Math.floor(Math.random() * colors.length)]
                });
            }
        };

        const drawParticles = () => {
            const w = window.innerWidth;
            const h = window.innerHeight;

            // Clear background with a solid color (more performant than clearRect if we want a trail effect, but clearRect is cleaner here)
            ctx.fillStyle = '#0a0a0a'; // Match brand-900
            ctx.fillRect(0, 0, w, h);

            // Update and draw
            for (let i = 0; i < particles.length; i++) {
                const p = particles[i];

                // Movement
                p.x += p.vx;
                p.y += p.vy;

                // Bounce off edges smoothly
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;

                // Mouse interaction (Repel)
                if (mouse.x !== null && mouse.y !== null) {
                    const dx = mouse.x - p.x;
                    const dy = mouse.y - p.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < mouse.radius) {
                        const forceDirectionX = dx / distance;
                        const forceDirectionY = dy / distance;
                        const force = (mouse.radius - distance) / mouse.radius;
                        
                        // Push particles away
                        p.x -= forceDirectionX * force * 2;
                        p.y -= forceDirectionY * force * 2;
                    }
                }

                // Draw Particle
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, TWO_PI);
                ctx.fillStyle = p.color;
                ctx.fill();

                // Draw Connections (Optimized O(N^2) loop)
                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dx = p.x - p2.x;
                    const dy = p.y - p2.y;
                    const distSq = dx * dx + dy * dy;

                    // Use squared distance to avoid expensive Math.sqrt
                    if (distSq < CONNECTION_DISTANCE * CONNECTION_DISTANCE) {
                        const distance = Math.sqrt(distSq);
                        // Opacity based on distance
                        const opacity = 1 - (distance / CONNECTION_DISTANCE);
                        
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(100, 150, 255, ${opacity * 0.2})`; // Subtle blue lines
                        ctx.lineWidth = 1;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }

            animationFrameId = requestAnimationFrame(drawParticles);
        };

        // Event Listeners
        const handleMouseMove = (e: MouseEvent) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        };

        const handleMouseLeave = () => {
            mouse.x = null;
            mouse.y = null;
        };

        window.addEventListener('resize', resizeCanvas);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseleave', handleMouseLeave);

        // Initialization
        resizeCanvas();
        drawParticles();

        // Cleanup
        return () => {
            window.removeEventListener('resize', resizeCanvas);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseleave', handleMouseLeave);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 z-0 pointer-events-none"
            style={{ display: 'block' }}
        />
    );
};

export default ParticleBackground;