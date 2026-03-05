import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createLogger } from '../../../utils/logger.js';
import { useLoading, LOADING_TYPES } from '../../../components/loading_screens/LoadingContext.js';
import * as serverApi from '../../../services/serverApi.js';

const logger = createLogger('useGameCreation.js');

export const useGameCreation = () => {
  const navigate = useNavigate();
  const { 
      isLoading, 
      loadingMessage, 
      showLoading, 
      hideLoading, 
      updateLoading 
  } = useLoading();
  
  const [error, setError] = useState(null);

  const createGameFromDetection = async (detectionResults, warpedImage, enhanceWithAI = false, originalImage = null) => {
    logger.debug('OpenCV Detection Results:', detectionResults);
    logger.debug('Enhance with AI:', enhanceWithAI);

    try {
      setError(null);
      // Show global loading screen
      showLoading(
          'Creating game...', 
          enhanceWithAI ? LOADING_TYPES.AI : LOADING_TYPES.STANDARD
      );

      // Create a new game
      const { gameId } = await serverApi.createGame();
      logger.info('Created game:', gameId);
      
      // Update loading context with gameId so AILoadingScreen can poll for assets
      updateLoading({ gameId, message: 'Uploading assets...' });

      // Upload original image (before perspective correction)
      if (originalImage) {
        await serverApi.uploadAsset(gameId, 'original', originalImage);
        logger.info('Uploaded original photo');
      }

      // Upload perspective-corrected image
      await serverApi.uploadAsset(gameId, 'upload', warpedImage);
      logger.info('Uploaded warped photo');

      updateLoading({ message: 'Processing assets...' });
      
      // Save detection metadata (server will automatically crop assets)
      await serverApi.saveMetadata(gameId, { detectionResults });
      logger.info('Saved metadata to backend (server is cropping assets...)');

      // If AI enhancement requested, enhance assets before navigating
      if (enhanceWithAI) {
        updateLoading({ message: 'Enhancing with AI... (this may take a minute)' });
        logger.info('Starting AI enhancement...');
        try {
          const enhancementResult = await serverApi.enhanceGameAssets(gameId, {
            backgroundRemoval: 'threshold',
            threshold: 245,
            featherRadius: 2
          });
          logger.info('AI enhancement complete (parallel batch mode):', enhancementResult);
        } catch (enhanceError) {
          logger.error('AI enhancement failed:', enhanceError);
          // Continue to game even if enhancement fails
          setError('AI enhancement failed, but game was created');
        }
      }

      updateLoading({ message: 'Launching game...' });
      
      // Navigate to the game page
      navigate(`/game/${gameId}`);
      
      hideLoading();
    } catch (err) {
      logger.error('Failed to save to backend:', err);
      setError('Failed to save game assets');
      hideLoading();
    }
  };

  const clearError = () => setError(null);

  return {
    isLoading,
    loadingMessage,
    error,
    createGameFromDetection,
    clearError
  };
};
