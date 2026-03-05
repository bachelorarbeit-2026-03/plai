import React from 'react';
import { useTranslation } from 'react-i18next';

const SearchBar = ({ value, onChange, placeholder }) => {
    const { t } = useTranslation();
    const displayPlaceholder = placeholder || t('gamesList.search.placeholder');

    return (
        <div className="relative group w-full sm:w-auto">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-slate-400 group-focus-within:text-orange-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
            </div>
            <input
                type="text"
                placeholder={displayPlaceholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="pl-10 pr-4 py-2.5 bg-white/80 backdrop-blur-sm border border-slate-300 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 w-full sm:w-64 transition-all shadow-sm"
            />
        </div>
    );
};

export default SearchBar;
