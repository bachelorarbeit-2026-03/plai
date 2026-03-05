import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { getGameInfo } from '../../services/serverApi.js';
import loadingVideo from '../assets/background/plai_loading_screen_video.mp4';

// Minimum time each image stays visible (ms)
const MIN_IMAGE_DISPLAY_TIME = 2000;

const AILoadingScreen = ({ gameId }) => {
    const { t } = useTranslation();

    // Get AI facts from translations (returns array)
    const aiFacts = t('loadingScreen.aiFacts', { returnObjects: true });
    const [currentFactIndex, setCurrentFactIndex] = useState(0);
    const [progress, setProgress] = useState(0);
    const [displayedImage, setDisplayedImage] = useState(null);
    const [animationKey, setAnimationKey] = useState(0);

    // Randomize initial fact on mount
    useEffect(() => {
        setCurrentFactIndex(Math.floor(Math.random() * aiFacts.length));
    }, []);

    // Refs for queue management (avoid stale closures)
    const imageQueueRef = useRef([]);
    const seenFilenamesRef = useRef(new Set());
    const lastSwitchTimeRef = useRef(0);
    const hasDisplayedImageRef = useRef(false);
    const isPreloadingRef = useRef(false);

    // Preload an image and return a promise
    const preloadImage = (url) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve(url);
            img.onerror = () => resolve(url); // Show even if error
            img.src = url;
        });
    };

    // Process the image queue - shows next image only if:
    // 1. There's an image in the queue AND
    // 2. Either no image is displayed yet, OR 2 seconds have passed
    const processQueue = async () => {
        if (imageQueueRef.current.length === 0) return;
        if (isPreloadingRef.current) return;

        const now = Date.now();
        const timeSinceLastSwitch = now - lastSwitchTimeRef.current;

        // Always wait minimum time if we already have an image displayed
        if (hasDisplayedImageRef.current && timeSinceLastSwitch < MIN_IMAGE_DISPLAY_TIME) {
            return;
        }

        // Preload next image before displaying
        isPreloadingRef.current = true;
        const nextImage = imageQueueRef.current.shift();
        await preloadImage(nextImage);

        // Update display after preload complete
        lastSwitchTimeRef.current = Date.now();
        hasDisplayedImageRef.current = true;
        setDisplayedImage(nextImage);
        setAnimationKey(prev => prev + 1);
        isPreloadingRef.current = false;
    };

    // Poll for new assets
    useEffect(() => {
        if (!gameId) return;

        const pollInterval = setInterval(async () => {
            try {
                const info = await getGameInfo(gameId);
                if (!info?.assets) return;

                // First priority: upload.png (user's original drawing)
                if (!seenFilenamesRef.current.has('upload.png')) {
                    const uploadFile = info.assets.find(a => a.filename === 'upload.png');
                    if (uploadFile) {
                        seenFilenamesRef.current.add('upload.png');
                        imageQueueRef.current.push(uploadFile.url);
                    }
                }

                // Queue any new enhanced files in order
                const enhancedFiles = info.assets
                    .filter(a => a.filename.includes('_enhanced.png'))
                    .sort((a, b) => a.filename.localeCompare(b.filename));

                for (const file of enhancedFiles) {
                    if (!seenFilenamesRef.current.has(file.filename)) {
                        seenFilenamesRef.current.add(file.filename);
                        imageQueueRef.current.push(file.url);
                    }
                }

                // Try to process queue
                processQueue();
            } catch (err) {}
        }, 250);

        return () => clearInterval(pollInterval);
    }, [gameId]);

    // Timer to process queue even when no new images arrive
    useEffect(() => {
        const queueTimer = setInterval(() => {
            processQueue();
        }, 500);
        return () => clearInterval(queueTimer);
    }, []);

    // Simple progress: 95% over 50 seconds
    useEffect(() => {
        const progressInterval = setInterval(() => {
            setProgress(prev => prev < 95 ? Math.min(prev + 1.9, 95) : prev);
        }, 1000);
        return () => clearInterval(progressInterval);
    }, []);

    // Pick random facts (avoiding repeats)
    useEffect(() => {
        const factInterval = setInterval(() => {
            setCurrentFactIndex(prev => {
                let next;
                do {
                    next = Math.floor(Math.random() * aiFacts.length);
                } while (next === prev && aiFacts.length > 1);
                return next;
            });
        }, 10000); // 10s
        return () => clearInterval(factInterval);
    }, [aiFacts.length]);

    return (
        <div className="fixed inset-0 z-[9999] font-sans bg-zinc-900 flex flex-col items-center justify-center p-6">
            {/* Video Background */}
            <video
                autoPlay
                loop
                muted
                playsInline
                className="absolute inset-0 w-full h-full object-cover"
            >
                <source src={loadingVideo} type="video/mp4" />
            </video>
            {/* Dark overlay for readability */}
            <div className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm" />

            <div className="relative w-full max-w-2xl flex flex-col items-center gap-12">

                {/* Heading */}
                <div className="text-center space-y-4">
                    <h1 className="text-4xl md:text-5xl font-bold text-white">
                        {progress >= 100 ? t('loadingScreen.ready') : t('loadingScreen.moment')}
                    </h1>
                    <p className="text-lg text-zinc-100">
                        {progress >= 100
                            ? t('loadingScreen.gameStarting')
                            : t('loadingScreen.generating')}
                    </p>
                </div>

                {/* Content */}
                <div className="w-full flex flex-col items-center gap-8">

                    {/* Image Display */}
                    <div className="w-full max-w-xl relative h-64 md:h-72 flex items-center justify-center perspective-1000">
                        {displayedImage ? (
                            <div
                                key={animationKey}
                                className="w-64 h-64 md:w-72 md:h-72 bg-zinc-900/50 rounded-3xl border border-zinc-700 flex items-center justify-center p-6 animate-image-pop"
                                style={{
                                    animation: 'imagePop 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, imageFloat 4s ease-in-out 0.6s infinite'
                                }}
                            >
                                <img
                                    src={displayedImage}
                                    alt={t('loadingScreen.generatedAsset')}
                                    className="w-full h-full object-contain drop-shadow-2xl"
                                />
                            </div>
                        ) : (
                            <div className="w-64 h-64 flex items-center justify-center">
                                <div className="w-12 h-12 border-4 border-zinc-700 border-t-orange-500 rounded-full animate-spin" />
                            </div>
                        )}
                    </div>

                    {/* Keyframe animations */}
                    <style>{`
                        @keyframes imagePop {
                            0% {
                                opacity: 0;
                                transform: scale(0.3) translateY(60px) rotate(-8deg);
                            }
                            50% {
                                transform: scale(1.08) translateY(-10px) rotate(2deg);
                            }
                            70% {
                                transform: scale(0.95) translateY(5px) rotate(-1deg);
                            }
                            100% {
                                opacity: 1;
                                transform: scale(1) translateY(0) rotate(0deg);
                            }
                        }
                        @keyframes imageFloat {
                            0%, 100% {
                                transform: translateY(0) rotate(0deg);
                            }
                            25% {
                                transform: translateY(-8px) rotate(1.5deg);
                            }
                            50% {
                                transform: translateY(-4px) rotate(-1deg);
                            }
                            75% {
                                transform: translateY(-10px) rotate(0.5deg);
                            }
                        }
                    `}</style>

                    {/* Fact Text */}
                    <div className="h-16 text-center max-w-lg">
                        <p key={currentFactIndex} className="text-zinc-400 text-sm md:text-base animate-in fade-in slide-in-from-bottom-2 duration-500 bg-zinc-900/70 rounded-lg p-4">
                            {aiFacts[currentFactIndex]}
                        </p>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full max-w-md">
                        <div className="text-xs font-mono text-zinc-500 mb-2 ">
                            <span>{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full bg-zinc-800 h-3 rounded-full overflow-hidden animate-pulse">
                            <div
                                className="h-full bg-gradient-to-r from-pink-500 via-orange-500 to-yellow-500 transition-all duration-1000 ease-linear"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AILoadingScreen;
