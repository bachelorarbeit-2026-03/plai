import React from 'react';
import { useTranslation } from 'react-i18next';

const GameCard = ({ game, onClick }) => {
    const { t, i18n } = useTranslation();

    const formatDate = (dateString) => {
        if (!dateString) return t('common.unknown');
        const locale = i18n.language === 'de' ? 'de-DE' : 'en-US';
        return new Date(dateString).toLocaleString(locale, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div
            onClick={() => onClick(game)}
            className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 overflow-hidden cursor-pointer group transition-all shadow-md hover:shadow-xl"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    onClick(game);
                }
            }}
        >
            <div className="relative w-full aspect-[9/16] bg-slate-100">
                {game.thumbnailUrl ? (
                    <img
                        src={game.thumbnailUrl}
                        alt={t('gamesList.card.gameAlt', { id: game.gameId })}
                        className="w-full h-full object-cover transition-all duration-300 group-hover:brightness-50"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <svg className="w-12 h-12 text-slate-400 group-hover:text-orange-500 transition" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </div>
                )}

                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
                    <div className="w-14 h-14 rounded-full bg-white/90 border border-slate-300 flex items-center justify-center shadow-lg">
                        <svg className="w-6 h-6 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </div>
                </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-white/60">
                <h3 className="text-slate-800 font-medium text-base truncate mb-1 group-hover:text-orange-500 transition-colors">
                    {game.gameName || game.gameId}
                </h3>
                <p className="text-slate-500 text-xs">
                    {formatDate(game.createdAt)}
                </p>
            </div>
        </div>
    );
};

export default GameCard;
