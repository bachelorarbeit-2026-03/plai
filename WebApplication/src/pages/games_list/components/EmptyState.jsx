import React from 'react';
import { useTranslation } from 'react-i18next';

const EmptyState = ({
    searchTerm,
    onClear,
    onCreate,
    title,
    icon
}) => {
    const { t } = useTranslation();
    const displayTitle = title || t('gamesList.empty.noGames');

    return (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 p-12 text-center col-span-full shadow-md">
            <div className="text-slate-500 mb-4">
                {icon || (
                    <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                )}
                <p className="text-lg">{displayTitle}</p>
            </div>
            {searchTerm ? (
                <button onClick={onClear} className="px-6 py-3 bg-slate-200 text-slate-800 font-medium rounded-xl hover:bg-slate-300 transition shadow-sm">
                    {t('gamesList.empty.clearSearch')}
                </button>
            ) : (
                onCreate && (
                    <button onClick={onCreate} className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-400 text-white font-medium rounded-xl hover:shadow-2xl hover:shadow-orange-500/30 transition">
                        {t('gamesList.empty.createFirst')}
                    </button>
                )
            )}
        </div>
    );
};

export default EmptyState;
