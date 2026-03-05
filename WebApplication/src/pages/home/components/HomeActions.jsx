import React from 'react';
import { useTranslation } from 'react-i18next';
import { IconCameraAi } from '@tabler/icons-react';

const HomeActions = ({ onOpenCamera, isVisible = true }) => {
    const { t } = useTranslation();

    return (
        <div
            className={`sticky bottom-8 z-50 flex justify-center px-6 pointer-events-none transition-all duration-300 transform ${
                isVisible ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0'
            }`}
        >
            <button
                onClick={onOpenCamera}
                disabled={!isVisible}
                className="pointer-events-auto group relative px-8 py-4 bg-gradient-to-r from-orange-500 to-pink-400 text-white font-medium rounded-full shadow-xl shadow-orange-500/20 hover:shadow-2xl hover:shadow-orange-500/40 hover:scale-105 transition-all active:scale-95 disabled:pointer-events-none"
            >
                <span className="relative z-10 flex items-center gap-2 text-lg">
                    <IconCameraAi size={28} stroke={1.5} />
                    {t('home.actions.capture')}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-pink-300 opacity-0 group-hover:opacity-100 transition-opacity rounded-full" />
            </button>
        </div>
    );
};

export default HomeActions;