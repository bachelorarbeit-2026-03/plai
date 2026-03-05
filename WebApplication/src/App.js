import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { LoadingProvider, useLoading } from './components/loading_screens/LoadingContext.js';
import AILoadingScreen from './components/loading_screens/AILoadingScreen.jsx';
import LoadingSpinner from './components/loading_screens/LoadingSpinner.jsx';
import ScrollToTop from './components/shared/ScrollToTop.jsx';
import BackgroundEffects from './components/shared/global/BackgroundEffects.jsx';
import PageHeader from './components/shared/global/PageHeader.jsx';
import Footer from './components/shared/global/Footer.jsx';
import HomePage from './pages/home/HomePage.jsx';
import HomeActions from './pages/home/components/HomeActions.jsx';
import CapturePage from './pages/camera_capture/CapturePage.jsx';
import GamePage from './pages/game_page/GamePage.jsx';
import GamesListPage from './pages/games_list/GamesListPage.jsx';
import DevelopmentPage from './pages/development/DevelopmentPage.jsx';

const GlobalLoader = () => {
    const { isLoading, loadingMessage, isAiLoading, loadingGameId } = useLoading();

    if (!isLoading) return null;

    if (isAiLoading) {
        return <AILoadingScreen gameId={loadingGameId} />;
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <LoadingSpinner message={loadingMessage} />
        </div>
    );
};

const GlobalHomeActions = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    // Check for modal parameters in URL
    const isModalOpen = location.search.includes('modal=');

    // Show only on Home (/) and when no modal is open
    const isVisible = location.pathname === '/' && !isModalOpen;

    return (
        <HomeActions 
            onOpenCamera={() => navigate('/capture')} 
            isVisible={isVisible} 
        />
    );
};

const AppContent = () => {
    const location = useLocation();
    const isFullscreenPage = location.pathname.startsWith('/capture') || location.pathname.startsWith('/game/');

    // Fix for iOS: Clear active/focus states when scrolling to prevent "sticky" selection
    useEffect(() => {
        let scrollTimer;
        let isScrolling = false;

        const handleScroll = () => {
            // Only blur non-input elements when actual scrolling occurs
            const activeEl = document.activeElement;
            if (activeEl && activeEl !== document.body) {
                // Don't blur inputs, textareas, or other form elements - user is interacting with them
                const isFormElement = activeEl.tagName === 'INPUT' ||
                                     activeEl.tagName === 'TEXTAREA' ||
                                     activeEl.tagName === 'SELECT' ||
                                     activeEl.isContentEditable;

                if (!isFormElement) {
                    activeEl.blur();
                }
            }

            // Clear any existing timer
            clearTimeout(scrollTimer);
            isScrolling = true;

            // Temporarily disable pointer events during scroll
            document.body.style.pointerEvents = 'none';

            // Re-enable pointer events after scroll ends
            scrollTimer = setTimeout(() => {
                document.body.style.pointerEvents = '';
                isScrolling = false;
            }, 150);
        };

        // Only listen to actual scroll events, not touchmove (which interferes with taps)
        window.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            clearTimeout(scrollTimer);
        };
    }, []);

    return (
        <>
            <BackgroundEffects />
            <ScrollToTop />
            <GlobalLoader />

            {!isFullscreenPage && <PageHeader />}

            <div className={!isFullscreenPage ? "min-h-screen flex flex-col pt-[72px]" : ""}>
                <div className={!isFullscreenPage ? "relative z-10 flex-1" : ""}>
                    <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/capture" element={<CapturePage />} />
                        <Route path="/games" element={<GamesListPage />} />
                        <Route path="/game/:gameId" element={<GamePage />} />
                        <Route path="/development" element={<DevelopmentPage />} />
                    </Routes>
                    <GlobalHomeActions />
                </div>
                {!isFullscreenPage && <Footer />}
            </div>
        </>
    );
};

function App() {
    return (
        <LoadingProvider>
            <Router>
                <AppContent />
            </Router>
        </LoadingProvider>
    );
}

export default App;
