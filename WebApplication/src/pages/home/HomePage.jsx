import React from 'react';
import TutorialSection from './components/TutorialSection.jsx';
import InspirationSection from './components/InspirationSection.jsx';
import TemplateDetector from '../../features/game_creation/components/TemplateDetector.jsx';
import AccessCode from '../../features/game_creation/components/AccessCode.jsx';
import HomeHero from './components/HomeHero.jsx';
import ErrorMessage from '../../components/shared/ErrorMessage.jsx';
import { useHomeLogic } from './useHomeLogic.js';

const HomePage = () => {
    const {
        capturedPhoto,
        showOpenCVDetector,
        showAccessCodeModal,
        error,
        handleOpenCamera,
        handlePhotoSelected,
        handleCloseModal,
        handleOpenCVDetection,
        handleBackFromDetect,
        handleBackFromAccess,
        handleAccessCodeSubmit,
        handleTestLoading,
        clearError,
        navigate
    } = useHomeLogic();

    return (
        <>
            <main className="max-w-6xl mx-auto px-6 py-6">
                <HomeHero />

                <TutorialSection />

                {/* Error Display */}
                {error && (
                    <ErrorMessage error={error} onAction={clearError} />
                )}

                <InspirationSection navigate={navigate} />
            </main>

            {/* OpenCV Detection Modal */}
            {showOpenCVDetector && capturedPhoto && (
                <TemplateDetector
                    imageData={capturedPhoto}
                    onDetectionComplete={handleOpenCVDetection}
                    onTestLoading={handleTestLoading}
                    onClose={handleCloseModal}
                    onBack={handleBackFromDetect}
                />
            )}

            {/* Access Code Modal */}
            {showAccessCodeModal && (
                <AccessCode
                    onSubmit={handleAccessCodeSubmit}
                    onClose={handleCloseModal}
                    onBack={handleBackFromAccess}
                />
            )}
        </>
    );
};

export default HomePage;
