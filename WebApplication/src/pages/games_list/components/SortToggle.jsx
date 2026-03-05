import React from 'react';
import { useTranslation } from 'react-i18next';

const SortToggle = ({ isNewest, onToggle }) => {
    const { t } = useTranslation();

    return (
        <button
            onClick={onToggle}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/80 backdrop-blur-sm border border-slate-300 rounded-xl text-slate-700 hover:text-slate-900 hover:border-orange-400 transition-all min-w-[140px] shadow-sm"
        >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
            {isNewest ? t('gamesList.sort.newest') : t('gamesList.sort.oldest')}
        </button>
    );
};

export default SortToggle;
