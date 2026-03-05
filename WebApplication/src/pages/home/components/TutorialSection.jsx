import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    IconArrowRightSquare,
    IconBorderCorners, IconBulb,
    IconChevronDown
} from '@tabler/icons-react';

import tipsBulbImage from '@/components/assets/tips_light_bulb.png';
import plaiApproved from '@/components/assets/plai_robots/plai_approved.png';
import plaiDisapproved from '@/components/assets/plai_robots/plai_disapproved_2.png';
import correct_player_right from '@/components/assets/tutorial/correct_player_right.jpeg';
import wrong_player_left from '@/components/assets/tutorial/wrong_player_left.jpeg';
import wrong_out_of_bounds from '@/components/assets/tutorial/wrong_out_of_bounds.jpeg';

const TutorialSection = () => {
    const { t } = useTranslation();
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div className="mt-6 w-full max-w-4xl mx-auto rounded-2xl overflow-hidden transition-all duration-500 shadow-sm bg-sky-100">
            {/* Header Button */}
            <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full flex items-center justify-between px-4 transition-colors group"
            >
                {/* Left Side: Gradient Line & Text */}
                <div className="flex items-center gap-2">
                    {/* The vertical gradient line */}
                    <div className="w-1 h-7 bg-gradient-to-b from-orange-400 to-pink-500 rounded-full" />
                    <IconBulb/>
                    <h3 className="text-xl text-slate-800 font-bold tracking-tight group-hover:text-slate-900 transition-colors">
                        {t('home.tutorial.title')}
                    </h3>
                </div>

                {/* Right Side: Image & Chevron */}
                <div className="flex items-center gap-3">
                    {/* Your Light Bulb Image */}
                    <img
                        src={tipsBulbImage}
                        alt="Tips"
                        className={`w-full h-16 pt-2 object-contain transition-transform duration-500 ease-out ${
                            isExpanded ? 'scale-110' : 'scale-100'
                        }`}
                    />

                    <IconChevronDown
                        className={`text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                        size={24}
                    />
                </div>
            </button>

            {/* Expanded Content */}
            <div
                className={`grid transition-[grid-template-rows] duration-500 ease-in-out ${
                    isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
            >
                <div className="overflow-hidden">
                    <div className="flex flex-col md:flex-row justify-center items-center gap-4 p-4 pt-0 ">

                        {/* Card 1 */}
                        <div className="flex-1 w-full">
                            <div className="relative bg-white rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex w-full aspect-[2/1] border-b border-slate-100 rounded-t-2xl overflow-hidden">
                                    {/* Left: Correct */}
                                    <div className="relative w-1/2 h-full bg-slate-50 border-r border-slate-100">
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={correct_player_right} className="w-full h-full" />
                                        </div>
                                    </div>

                                    {/* Right: Wrong */}
                                    <div className="relative w-1/2 h-full bg-slate-50">
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={wrong_player_left} className="w-full h-full" />
                                        </div>
                                        {/* Red X cross */}
{/*                                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                            <div className="absolute w-[140%] h-1.5 bg-red-500/60 rotate-45 rounded-full shadow-sm" />
                                            <div className="absolute w-[140%] h-1.5 bg-red-500/60 -rotate-45 rounded-full shadow-sm" />
                                        </div>*/}
                                    </div>
                                </div>
                                <div className="p-4">
                                    <div className="flex items-center justify-center gap-2">
                                        <IconArrowRightSquare size={28} stroke={1.5} className="text-green-500" />
                                        <p className="text-sm font-medium text-slate-700">{t('home.tutorial.tip1')}</p>
                                    </div>
                                </div>
                                {/* Robots positioned relative to card, outside overflow-hidden */}
                                <div className="absolute right-1/2 bottom-14 w-16 h-16 z-20 translate-y-3 translate-x-3">
                                    <img src={plaiApproved} className="w-full h-full object-contain" />
                                </div>
                                <div className="absolute right-0 bottom-14 w-16 h-16 z-20 translate-y-3 translate-x-3">
                                    <img src={plaiDisapproved} className="w-full h-full object-contain" />
                                </div>
                            </div>
                        </div>

                        {/* Card 2 */}
                        <div className="flex-1 w-full">
                            <div className="relative bg-white rounded-2xl border border-slate-200 shadow-sm">
                                <div className="flex w-full aspect-[2/1] border-b border-slate-100 rounded-t-2xl overflow-hidden">
                                    {/* Left: Correct */}
                                    <div className="relative w-1/2 h-full bg-slate-50 border-r border-slate-100">
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={correct_player_right} className="w-full h-full" />
                                        </div>
                                    </div>
                                    {/* Right: Wrong */}
                                    <div className="relative w-1/2 h-full bg-slate-50">
                                        <div className="relative w-full h-full flex items-center justify-center">
                                            <img src={wrong_out_of_bounds} className="w-full h-full" />
                                        </div>
                                        {/* Red X cross */}
{/*                                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                            <div className="absolute w-[140%] h-1.5 bg-red-500/60 rotate-45 rounded-full shadow-sm" />
                                            <div className="absolute w-[140%] h-1.5 bg-red-500/60 -rotate-45 rounded-full shadow-sm" />
                                        </div>*/}
                                    </div>
                                </div>
                                <div className="p-4">
                                    <div className="flex items-center justify-center gap-2">
                                        <IconBorderCorners size={28} stroke={1.5} className="text-orange-500" />
                                        <p className="text-sm font-medium text-slate-700">{t('home.tutorial.tip2')}</p>
                                    </div>
                                </div>
                                {/* Robots positioned relative to card, outside overflow-hidden */}
                                <div className="absolute right-1/2 bottom-14 w-16 h-16 z-20 translate-y-3 translate-x-3">
                                    <img src={plaiApproved} className="w-full h-full object-contain" />
                                </div>
                                <div className="absolute right-0 bottom-14 w-16 h-16 z-20 translate-y-3 translate-x-3">
                                    <img src={plaiDisapproved} className="w-full h-full object-contain" />
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default TutorialSection;