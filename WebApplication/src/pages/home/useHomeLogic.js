import { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useGameCreation } from '../../features/game_creation/hooks/useGameCreation.js';
import { useLoading, LOADING_TYPES } from '../../components/loading_screens/LoadingContext.js';

export const useHomeLogic = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    
    const { error, createGameFromDetection, clearError } = useGameCreation();
    const { showLoading } = useLoading();
    
    const [capturedPhoto, setCapturedPhoto] = useState(location.state?.capturedPhoto || null);
    const [finalImage, setFinalImage] = useState(null);
    const [detectionData, setDetectionData] = useState({ results: null, enhance: false });

    // Local state for immediate responsiveness (fixes iOS keyboard focus)
    // Initialize from URL to support refresh/deep link
    const [activeModal, setActiveModal] = useState(searchParams.get('modal'));

    // Sync URL -> Local (Handle Browser Back Button)
    const modalParam = searchParams.get('modal');
    useEffect(() => {
        if (modalParam !== activeModal) {
            setActiveModal(modalParam);
        }
    }, [modalParam]);

    // Derived state from local activeModal
    const showOpenCVDetector = activeModal === 'detect';
    const showAccessCodeModal = activeModal === 'access';

    // Cleanup navigation state after initialization
    useEffect(() => {
        if (location.state?.capturedPhoto) {
            navigate(location.search, { replace: true, state: {} });
        }
    }, [location.state, location.search, navigate]);

    const handlePhotoSelected = (file) => {
        setCapturedPhoto(file);
        setActiveModal('detect');
        setSearchParams({ modal: 'detect' });
    };

    const handleCloseModal = () => {
        setActiveModal(null);
        setSearchParams({});
        setCapturedPhoto(null);
        setFinalImage(null);
        setDetectionData({ results: null, enhance: false });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleOpenCVDetection = (results, warpedImage, enhanceWithAI = false, originalImage = null) => {
        setDetectionData({ results, enhance: enhanceWithAI, originalImage });
        setFinalImage(warpedImage);
        setActiveModal('access');
        setSearchParams({ modal: 'access' });
    };

    const handleBackFromDetect = () => {
        setActiveModal(null);
        setSearchParams({});
        setCapturedPhoto(null);
        navigate('/capture');
    };

    const handleBackFromAccess = () => {
        setActiveModal('detect');
        setSearchParams({ modal: 'detect' });
    };

    const handleAccessCodeSubmit = async () => {
        setActiveModal(null);
        setSearchParams({});
        await createGameFromDetection(detectionData.results, finalImage, detectionData.enhance, detectionData.originalImage);
    };

    const handleTestLoading = () => {
        setActiveModal(null);
        setSearchParams({});
        showLoading('Testing AI Loading Screen...', LOADING_TYPES.AI, '2026_02_05_000156');
    };

    return {
        capturedPhoto,
        showOpenCVDetector,
        showAccessCodeModal,
        error,
        handleOpenCamera: () => navigate('/capture'),
        handlePhotoSelected,
        handleCloseModal,
        handleOpenCVDetection,
        handleBackFromDetect,
        handleBackFromAccess,
        handleAccessCodeSubmit,
        handleTestLoading,
        clearError,
        navigate
    };
};