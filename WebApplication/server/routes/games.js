import express from 'express';
import * as assetService from '../services/assetService.js';
import * as assetEnhancementService from '../services/enhancement/index.js';
import { validateGameId, validateAssetType, validateImageData, sanitizeMetadata } from '../middleware/validation.js';
import { sendSuccess, errors } from '../utils/errorResponse.js';
import { createLogger } from '../utils/logger.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();
const logger = createLogger('GamesRoute');

const listGames = async (req, res) => {
  logger.debug('Listing all games');
  const games = await assetService.listGames();

  sendSuccess(res, {
    games,
    count: games.length
  });
};

const createGame = async (req, res) => {
  const gameId = await assetService.createGame();
  logger.info('Game created', { gameId });

  sendSuccess(res, {
    gameId,
    message: 'Game created successfully',
    uploadUrl: `/api/games/${gameId}/assets`
  }, 201);
};

const uploadAsset = async (req, res) => {
  const { gameId } = req.params;
  const { assetType, imageData } = req.body;

  logger.info('Uploading asset', { gameId, assetType });

  await assetService.saveBase64Asset(gameId, assetType, imageData);

  logger.info('Asset uploaded successfully', { gameId, assetType });
  sendSuccess(res, {
    gameId,
    assetType,
    message: 'Asset uploaded successfully',
    url: `/uploads/${gameId}/${assetType}.png`
  });
};

const saveMetadata = async (req, res) => {
  const { gameId } = req.params;
  // Metadata can come wrapped or direct - sanitizeMetadata handles both
  const metadata = req.body.hasOwnProperty('metadata') ? req.body.metadata : req.body;

  logger.info('Saving metadata', { gameId });

  await assetService.saveMetadata(gameId, metadata);

  logger.info('Metadata saved successfully', { gameId });
  sendSuccess(res, {
    gameId,
    message: 'Metadata saved successfully'
  });
};

const getGame = async (req, res) => {
  const { gameId } = req.params;

  const gameInfo = await assetService.getGameInfo(gameId);
  
  if (!gameInfo) {
    return errors.notFound(res, 'Game not found');
  }

  sendSuccess(res, {
    gameId,
    ...gameInfo
  });
};

const enhanceGame = async (req, res) => {
  const { gameId } = req.params;
  const { backgroundRemoval = 'threshold', threshold = 245, featherRadius = 2 } = req.body;

  logger.info('Starting AI enhancement', { gameId, backgroundRemoval, threshold });

  // Step 1: Analyze template and generate AI prompts
  const prompts = await assetEnhancementService.analyzeTemplateAndGeneratePrompts(gameId);

  // Step 2: Enhance assets using generated prompts and remove backgrounds
  const results = await assetEnhancementService.enhanceAssetsWithPrompts(gameId, prompts, {
    backgroundRemoval,
    threshold,
    featherRadius
  });

  const enhancementResult = { prompts, results };
  logger.info('AI enhancement complete', { gameId, successCount: Object.keys(enhancementResult.results).length });

  // Generate wallpaper and player states in parallel
  logger.info('Generating wallpaper and player states in parallel', { gameId });

  const [wallpaperResult, playerStatesResult] = await Promise.all([
    // Wallpaper generation
    assetEnhancementService.generateLoadingWallpaper(gameId)
      .then(res => {
        if (res.success) logger.info('Wallpaper generated successfully', { gameId });
        else logger.warn('Wallpaper generation failed', { gameId, reason: res.reason });
        return res;
      }),

    // Player states generation
    assetEnhancementService.generatePlayerStates(gameId, { threshold, featherRadius })
      .then(res => {
        logger.info('Player states complete', { gameId, states: res });
        return res;
      })
  ]);

  sendSuccess(res, {
    gameId,
    prompts: enhancementResult.prompts,
    results: enhancementResult.results,
    wallpaper: wallpaperResult,
    playerStates: playerStatesResult,
    message: 'Asset enhancement complete'
  });
};

router.route('/')
  .get(asyncHandler(listGames))
  .post(asyncHandler(createGame));

router.post(
  '/:gameId/asset',
  validateGameId,
  validateAssetType,
  validateImageData,
  asyncHandler(uploadAsset)
);

router.post(
  '/:gameId/metadata',
  validateGameId,
  sanitizeMetadata,
  asyncHandler(saveMetadata)
);

router.get(
  '/:gameId',
  validateGameId,
  asyncHandler(getGame)
);

router.post(
  '/:gameId/enhance',
  validateGameId,
  asyncHandler(enhanceGame)
);

export default router;