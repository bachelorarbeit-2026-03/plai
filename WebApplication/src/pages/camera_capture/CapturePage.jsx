import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { IconFolder } from '@tabler/icons-react';
import { useCameraCapture } from './useCameraCapture.js';
import CloseButton from '../../components/shared/CloseButton.jsx';
import ErrorMessage from '../../components/shared/ErrorMessage.jsx';

const CapturePage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const {
        capturedPhoto,
        videoRef,
        canvasRef,
        openCamera,
        closeCamera,
        capturePhoto,
        error
    } = useCameraCapture();

    // Initialize camera on mount
    useEffect(() => {
        openCamera();
        return () => closeCamera();
    }, []);

    // Navigate when photo is captured
    useEffect(() => {
        if (capturedPhoto) {
            navigate('/?modal=detect', { state: { capturedPhoto } });
        }
    }, [capturedPhoto, navigate]);

    const handleClose = () => {
        closeCamera();
        navigate('/');
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            navigate('/?modal=detect', { state: { capturedPhoto: file } });
        }
    };

    return (
        <main className="fixed inset-0 z-50 bg-black flex flex-col h-[100dvh] overflow-hidden">
            <CloseButton onClick={handleClose} />
            
            {error && (
                <div className="absolute top-20 left-0 right-0 z-[60] px-4">
                    <ErrorMessage error={error} onAction={handleClose} actionLabel="Close" />
                </div>
            )}

            {/* Camera Preview */}
            <div className="flex-1 flex items-center justify-center relative overflow-hidden">
                <div className="relative w-full aspect-[1/1.414]">
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 w-full h-full object-cover"
                    />
                    
                    {/* DIN A4 Guide Overlay */}
                    <div className="absolute inset-2 pointer-events-none">

                        {/* Dotted Border - Inset slightly */}
                        <div className="absolute inset-2 border-2 border-white/30 rounded-lg animate-pulse border-dotted" />

                        {/* Corners */}
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white/50 rounded-tl-lg" />
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white/50 rounded-tr-lg" />
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white/50 rounded-bl-lg" />
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white/50 rounded-br-lg" />

                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-black pb-safe pt-6 px-8 relative">
                <div className="flex items-center justify-center relative">
                    {/* Gallery/Upload Button */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors"
                        aria-label={t('capture.uploadFromFiles')}
                    >
                        <div className="p-3 rounded-full bg-zinc-800/50 backdrop-blur border border-zinc-700">
                            <IconFolder size={24} stroke={1.5} />
                        </div>
                    </button>

                    <button
                        onClick={capturePhoto}
                        aria-label={t('capture.capturePhoto')}
                        className="w-20 h-20 mx-auto block bg-white rounded-full hover:scale-110 transition-transform shadow-2xl border-4 border-zinc-800 active:scale-95"
                    >
                        <div className="w-16 h-16 mx-auto bg-gradient-to-br from-orange-500 to-pink-400 rounded-full" />
                    </button>
                </div>
                <p className="text-white text-center mt-4 text-sm font-light tracking-wide opacity-50">{t('capture.tapToCapture')}</p>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                />
            </div>

            <canvas ref={canvasRef} className="hidden" />
        </main>
    );
};

export default CapturePage;
