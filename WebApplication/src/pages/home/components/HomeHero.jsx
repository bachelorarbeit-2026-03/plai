import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import plaiLogo from '@/components/assets/branding/plai_orange_stars.png';
import plaiDraw from '@/components/assets/plai_robots/plai_01_drawing.png';
import plaiCapture from '@/components/assets/plai_robots/plai_02_capture.png';
import plaiPlay from '@/components/assets/plai_robots/plai_03_play.png';
import videoDrawing from '@/components/assets/steps_videos/header_01_drawing2.mp4';
import videoPhoto from '@/components/assets/steps_videos/header_02_photo.mp4';
import videoPlay from '@/components/assets/steps_videos/header_03_play.mp4';

const STEPS_DATA = [
    {
        id: 'draw',
        labelKey: 'home.hero.step1',
        image: plaiDraw,
        video: videoDrawing
    },
    {
        id: 'capture',
        labelKey: 'home.hero.step2',
        image: plaiCapture,
        video: videoPhoto
    },
    {
        id: 'play',
        labelKey: 'home.hero.step3',
        image: plaiPlay,
        video: videoPlay
    }
];

const THEME_COLOR = '#000000'; // Orange
const THEME_SHADOW = 'rgba(251, 146, 60, 0.15)';

const HomeHero = () => {
    const { t } = useTranslation();
    const [activeStep, setActiveStep] = useState(0);
    const videoRefs = React.useRef([]);

    useEffect(() => {
        // Reset and play the video for the new active step
        if (videoRefs.current[activeStep]) {
            videoRefs.current[activeStep].currentTime = 0;
            videoRefs.current[activeStep].play().catch(() => {}); // catch play errors
        }

        const interval = setInterval(() => setActiveStep(p => (p + 1) % STEPS_DATA.length), 4000);
        return () => clearInterval(interval);
    }, [activeStep]);

    return (
        <>
            <style>
                {`
                    @keyframes gentle-bounce {
                        0%, 100% { transform: translateY(0); }
                        60% { transform: translateY(-6px) rotate(-2deg); }
                    }
                `}
            </style>
            <div className="flex justify-center mb-4 mt-6">
                <img src={plaiLogo} alt="PLAI" className="h-24" />
            </div>

            <div className="text-center mb-8">
                <p className="text-xl font-extrabold text-slate-700 max-w-2xl mx-auto tracking-wider">
                    {t('home.hero.title')}
                </p>
                <p className="text-l font-semibold text-slate-700">
                    {t('home.hero.subtitle')}
                </p>
            </div>

            {/* Content Container */}
            <div className="flex justify-center max-w-5xl mx-auto pb-16">
                {/* Video Preview Wrapper */}
                <div className="relative w-[32rem]">
                    {/* Main Video Box */}
                    <div
                        className="bg-white/80 backdrop-blur-sm rounded-2xl border-4 overflow-hidden transition-colors duration-500 shadow-lg relative z-10"
                        style={{
                            borderColor: 'white',
                            boxShadow: `0 0 20px ${THEME_SHADOW}`
                        }}
                    >
                        <div className="relative w-full aspect-[4/3] bg-slate-100 flex items-center justify-center">
                            {STEPS_DATA.map((step, index) => (
                                <video
                                    key={step.id}
                                    ref={el => videoRefs.current[index] = el}
                                    autoPlay loop muted playsInline
                                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${index === activeStep ? 'opacity-100 z-10' : 'opacity-0 z-0'}`}
                                >
                                    <source src={step.video} type="video/mp4" />
                                </video>
                            ))}
                        </div>
                    </div>

                    {/* Overlay Step Indicators (Bottom) */}
                    <div className="absolute bottom-0 left-0 right-0 translate-y-3 flex justify-center gap-20 lg:gap-32 z-20">
                        {STEPS_DATA.map((step, index) => (
                            <button
                                key={step.id}
                                onClick={() => setActiveStep(index)}
                                className="flex flex-col items-center cursor-pointer transition-all duration-500 group relative"
                                style={{
                                    zIndex: index === activeStep ? 30 : 20,
                                }}
                            >
                                {/* Layout Anchor (holds space) */}
                                <div className="relative w-16 h-16 flex items-end justify-center">
                                    {/* High-res Image Wrapper (Scales from bottom) */}
                                    <div
                                        className="absolute bottom-0 w-40 h-40 flex items-end justify-center transition-all duration-500 ease-out origin-bottom"
                                        style={{
                                            transform: index === activeStep ? 'scale(0.8) translateY(25px)' : 'scale(0.4)',
                                            filter: index === activeStep ? 'grayscale(0.0) opacity(1.0) drop-shadow(0 8px 8px rgba(0,0,0,0.2))' : 'grayscale(0.5) opacity(0.6)',
                                        }}
                                    >
                                        <img
                                            src={step.image}
                                            alt={t(step.labelKey)}
                                            className="w-full h-full object-contain"
                                            style={{
                                                animation: index === activeStep ? 'gentle-bounce 2s infinite ease-in-out' : 'none'
                                            }}
                                        />
                                    </div>

                                    {/* Number Overlay for Unselected State */}
                                    <div 
                                        className={`absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-white shadow-md border flex items-center justify-center font-bold text-sm transition-all duration-300
                                            ${index !== activeStep ? 'opacity-100 scale-100 delay-100' : 'opacity-0 scale-0'}`}
                                        style={{ 
                                            borderColor: THEME_COLOR,
                                            color: THEME_COLOR 
                                        }}
                                    >
                                        {index + 1}
                                    </div>
                                </div>
                                
                                {/* Label - White Capsule */}
                                <div 
                                    className={`absolute top-full text-sm font-bold px-4 py-1.5 rounded-full bg-white shadow-lg transition-all duration-300 whitespace-nowrap border-2
                                        ${index === activeStep ? 'opacity-100 translate-y-0 animate-bounce' : 'opacity-0 -translate-y-2'}`}
                                    style={{
                                        borderColor: index === activeStep ? THEME_COLOR : 'transparent',
                                        color: THEME_COLOR, // Colored text inside
                                    }}
                                >
                                    {t(step.labelKey)}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            </div>


            <div className="max-w-4xl mx-auto px-5">
                <button
                    onClick={() => window.dispatchEvent(new CustomEvent('open-main-menu'))}
                    className="text-sm text-slate-500 hover:text-orange-500 underline transition-colors"
                >
                    {t('home.hero.templateLink')}
                </button>
            </div>


        </>
    );
};
export default HomeHero;