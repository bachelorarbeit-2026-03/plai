import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { IconDeviceGamepad2, IconArrowRight } from '@tabler/icons-react';
import exampleGameImage from '@/components/assets/other/games_preview.png';
import plaiInviting from '@/components/assets/plai_robots/plai_inviting.png';

const InspirationSection = ({ navigate }) => {
    const { t } = useTranslation();
    const sectionRef = useRef(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => setIsVisible(entry.isIntersecting),
            { threshold: 0.5 }
        );

        if (sectionRef.current) observer.observe(sectionRef.current);
        return () => sectionRef.current && observer.unobserve(sectionRef.current);
    }, []);

    return (
        <div
            ref={sectionRef}
            className="mt-6 w-full max-w-4xl mx-auto rounded-2xl overflow-hidden transition-all duration-500 shadow-sm bg-sky-100 cursor-pointer group hover:bg-sky-50"
            onClick={() => navigate('/games')}
        >
            <div className="relative p-6 flex flex-col md:flex-row items-center justify-between gap-8 overflow-hidden">

                {/* Left Side: Content */}
                <div className="flex-1 flex flex-col items-start z-10 mt-4 m-8">

                    {/* Header with Gradient Line (Matches Tutorial Theme) */}
                    <div className="flex items-center gap-4 mb-6">
                        <h3 className="text-2xl text-slate-800 font-bold tracking-tight">
                            {t('home.inspiration.title')}
                        </h3>
                    </div>

                    {/* Action Button */}
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-bold text-sm shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:text-orange-500 group-hover:border-orange-200">
                        <IconDeviceGamepad2 size={20}/>
                        {t('home.inspiration.browseAll')}
                        <IconArrowRight size={20}/>
                    </button>
                </div>

                {/* Right Side: Visuals (Robot + Screenshot) */}
                <div className="w-full md:w-1/2 h-32 md:h-64 relative flex items-center justify-center md:justify-end">

                    {/* The Game Screenshot (Tilted & Behind) */}
                    <div
                        className={`absolute right-12 w-80 rounded-xl bg-white border-8 border-white transition-transform duration-700 ease-out origin-bottom-right z-0 ${
                            isVisible ? 'rotate-[2deg] scale-100' : 'rotate-0 scale-95 opacity-50'
                        }`}
                    >
                        <img
                            src={exampleGameImage}
                            alt={t('home.inspiration.exampleGame')}
                            className="w-full h-full object-cover rounded-lg"
                        />
                    </div>

                    {/* The Inviting Robot (Front & Center) */}
                    <img
                        src={plaiInviting}
                        className={`relative z-10 pl-48 h-32 md:h-44 object-contain transform transition-transform duration-500 ${
                            isVisible ? 'translate-y-0 scale-100' : 'translate-y-10 scale-90 opacity-0'
                        }`}
                    />
                </div>

            </div>
        </div>
    );
};

export default InspirationSection;