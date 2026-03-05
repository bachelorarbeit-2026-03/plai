import React, { useEffect, useRef } from 'react';
import cloudImage from '@/components/assets/background/cloud.png';

const BackgroundEffects = () => {
    const containerRef = useRef(null);

    const scrollState = useRef({
        target: 0,
        current: 0
    });

    useEffect(() => {
        let requestID;

        const handleScroll = () => {
            scrollState.current.target = window.scrollY;
        };

        const updateFrame = () => {
            const { target, current } = scrollState.current;

            const diff = target - current;
            const lerpFactor = 0.08;

            // 0.01 so it doesn't "snap" to a stop visibly
            if (Math.abs(diff) > 0.01) {
                const newCurrent = current + diff * lerpFactor;
                scrollState.current.current = newCurrent;

                if (containerRef.current) {
                    // We use high-precision decimals for the CSS variable
                    containerRef.current.style.setProperty('--scrollTop', `${newCurrent}px`);
                }

                // Keep the loop running if we are still moving
                requestID = requestAnimationFrame(updateFrame);
            } else {
                requestID = requestAnimationFrame(updateFrame);
            }
        };

        window.addEventListener('scroll', handleScroll);

        updateFrame();

        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (requestID) cancelAnimationFrame(requestID);
        };
    }, []);

    return (
        <>
            <style>
                {`
                @keyframes floatRight {
                    0% { transform: translateX(-150%); }
                    100% { transform: translateX(100vw); }
                }
                .animate-cloud {
                    animation-name: floatRight;
                    animation-timing-function: linear;
                    animation-iteration-count: infinite;
                    /* GPU Hint */
                    will-change: transform;
                    /* Force Hardware Acceleration in WebKit */
                    transform: translateZ(0); 
                }
                
                .parallax-wrapper {
                    position: absolute;
                    width: 100%;
                    will-change: transform;
                    /* translate3d forces GPU rendering on iOS */
                    transform: translate3d(0, calc(var(--scrollTop, 0px) * var(--speed, 0.1) * -1), 0);
                }
                `}
            </style>

            <div
                ref={containerRef}
                className="fixed inset-0 -z-50 pointer-events-none overflow-hidden"
            >
                {/* Sky Gradient */}
                <div className="absolute inset-0 bg-gradient-to-b from-sky-400/50 to-sky-500/25" />

                {/* --- CLOUD LAYER 1 (Back / Slowest) --- */}
                <div className="parallax-wrapper top-[10%]" style={{ '--speed': 0.05 }}>
                    <img
                        src={cloudImage}
                        alt=""
                        className="absolute opacity-60 w-24 animate-cloud"
                        style={{ animationDuration: '60s', left: '-10%' }}
                    />
                </div>

                {/* --- CLOUD LAYER 2 (Middle) --- */}
                <div className="parallax-wrapper top-[26%]" style={{ '--speed': 0.1 }}>
                    <img
                        src={cloudImage}
                        alt=""
                        className="absolute opacity-80 w-32 animate-cloud"
                        style={{ animationDuration: '45s', animationDelay: '-10s' }}
                    />
                </div>

                <div className="parallax-wrapper top-[15%]" style={{ '--speed': 0.08 }}>
                    <img
                        src={cloudImage}
                        alt=""
                        className="absolute opacity-70 w-28 animate-cloud"
                        style={{ animationDuration: '50s', animationDelay: '-5s' }}
                    />
                </div>

                {/* --- CLOUD LAYER 3 (Front / Faster) --- */}
                <div className="parallax-wrapper top-[55%]" style={{ '--speed': 0.2 }}>
                    <img
                        src={cloudImage}
                        alt=""
                        className="absolute opacity-90 w-48 animate-cloud"
                        style={{ animationDuration: '35s', animationDelay: '-15s' }}
                    />
                </div>

                {/* --- BIG BOTTOM CLOUD (Very Close / Fastest) --- */}
                <div className="parallax-wrapper top-[80%]" style={{ '--speed': 0.3 }}>
                    <img
                        src={cloudImage}
                        alt=""
                        className="absolute opacity-50 w-72 animate-cloud"
                        style={{ animationDuration: '80s', animationDelay: '-2s' }}
                    />
                </div>

            </div>
        </>
    );
};

export default BackgroundEffects;