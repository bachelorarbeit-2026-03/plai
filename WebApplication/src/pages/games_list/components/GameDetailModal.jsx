import React, { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { IconX, IconCopy, IconCheck, IconChevronLeft, IconChevronRight, IconShare } from '@tabler/icons-react';

const slides = (gameId, t) => [
    {
        src: `/uploads/${gameId}/original.jpg`,
        fallback: `/uploads/${gameId}/upload.png`,
        alt: t('gamesList.detail.originalAlt', 'Original uploaded drawing'),
    },
    {
        src: `/uploads/${gameId}/start_wallpaper_enhanced.png`,
        alt: t('gamesList.detail.wallpaperAlt', 'AI generated game wallpaper'),
    },
];

const GameDetailModal = ({ game, onClose, onPlay }) => {
    const { t } = useTranslation();
    const scrollRef = useRef(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [copied, setCopied] = useState(false);
    const items = slides(game.gameId, t);

    useEffect(() => {
        const container = scrollRef.current;
        if (!container) return;

        const handleScroll = () => {
            const index = Math.round(container.scrollLeft / container.offsetWidth);
            setActiveIndex(index);
        };

        container.addEventListener('scroll', handleScroll, { passive: true });
        return () => container.removeEventListener('scroll', handleScroll);
    }, []);

    const scrollTo = (index) => {
        scrollRef.current?.scrollTo({ left: index * scrollRef.current.offsetWidth, behavior: 'smooth' });
    };

    const handleShare = async () => {
        const gameUrl = `${window.location.origin}/game/${game.gameId}`;

        if (navigator.share) {
            try {
                await navigator.share({ title: game.name || 'PLAI', url: gameUrl });
                return;
            } catch (err) {
                if (err.name === 'AbortError') return;
            }
        }

        const fallbackCopy = (text) => {
            const textarea = document.createElement('textarea');
            textarea.value = text;
            textarea.style.position = 'fixed';
            textarea.style.opacity = '0';
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
        };

        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(gameUrl).catch(() => fallbackCopy(gameUrl));
        } else {
            fallbackCopy(gameUrl);
        }

        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
            {/* Light dimmed backdrop */}
            <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

            {/* Card */}
            <div
                className="relative w-full max-w-xs rounded-2xl overflow-hidden shadow-2xl bg-white/80 backdrop-blur-xl"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                >
                    <IconX size={14} />
                </button>

                {/* Image carousel */}
                <div className="relative">
                    <div
                        ref={scrollRef}
                        className="flex overflow-x-auto snap-x snap-mandatory"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        {items.map((slide, i) => (
                            <div key={i} className="w-full flex-shrink-0 snap-center flex items-center">
                                <img
                                    src={slide.src}
                                    alt={slide.alt}
                                    className="w-full object-contain"
                                    onError={(e) => {
                                        if (slide.fallback && e.target.src !== slide.fallback) {
                                            e.target.src = slide.fallback;
                                        }
                                    }}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Left arrow */}
                    {activeIndex > 0 && (
                        <button
                            onClick={() => scrollTo(activeIndex - 1)}
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                        >
                            <IconChevronLeft size={18} />
                        </button>
                    )}

                    {/* Right arrow */}
                    {activeIndex < items.length - 1 && (
                        <button
                            onClick={() => scrollTo(activeIndex + 1)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                        >
                            <IconChevronRight size={18} />
                        </button>
                    )}

                    {/* Dot indicators */}
                    <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
                        {items.map((_, i) => (
                            <button
                                key={i}
                                onClick={() => scrollTo(i)}
                                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                    i === activeIndex
                                        ? 'bg-white w-5'
                                        : 'bg-white/50 w-1.5 hover:bg-white/70'
                                }`}
                            />
                        ))}
                    </div>
                </div>

                {/* Bottom section */}
                <div className="p-4 space-y-2.5">
                    <button
                        onClick={() => onPlay(game.gameId)}
                        className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                        {t('gamesList.detail.play', 'Play Game!')}
                    </button>

                    <button
                        onClick={handleShare}
                        className={`w-full py-2.5 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer border ${
                            copied
                                ? 'bg-green-50 border-green-200 text-green-600'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        {copied ? (
                            <>
                                <IconCheck size={16} />
                                {t('gamesList.card.copied', 'Copied!')}
                            </>
                        ) : (
                            <>
                                <IconShare size={16} />
                                {t('gamesList.card.share', 'Share')}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GameDetailModal;
