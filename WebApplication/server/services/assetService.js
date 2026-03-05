import fs from 'fs/promises';
import path from 'path';
import { generateGameId } from '../utils/gameIdGenerator.js';
import { UPLOADS_DIR } from '../config/constants.js';
import { base64ToBuffer, getMimeType } from '../utils/imageUtils.js';
import sharp from 'sharp';
import { createLogger } from '../utils/logger.js';

const logger = createLogger(import.meta.url);

// Ensure the uploads directory exists
await fs.mkdir(UPLOADS_DIR, { recursive: true });

const getGamePath = (gameId, ...segments) => path.join(UPLOADS_DIR, gameId, ...segments);

const fileExists = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

const verifyGameExists = async (gameId) => {
  if (!await fileExists(getGamePath(gameId))) {
    throw new Error(`Game ${gameId} not found`);
  }
};

const loadMetadata = async (gameId) => {
  try {
    const data = await fs.readFile(getGamePath(gameId, 'metadata.json'), 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return error.code === 'ENOENT' ? null : Promise.reject(error);
  }
};

export async function createGame() {
  const gameId = await generateGameId();
  await fs.mkdir(getGamePath(gameId), { recursive: true });

  const initialMetadata = {
    createdAt: new Date().toISOString(),
    gameId
  };

  await fs.writeFile(
    getGamePath(gameId, 'metadata.json'),
    JSON.stringify(initialMetadata, null, 2),
    'utf-8'
  );

  logger.info(`Created game: ${gameId}`);
  return gameId;
}

export async function saveBase64Asset(gameId, assetType, base64Data) {
  await verifyGameExists(gameId);

  const buffer = base64ToBuffer(base64Data);

  // Detect image format from data URI or default to PNG
  const mimeType = getMimeType(base64Data);
  const rawFormat = mimeType.split('/')[1];
  const format = rawFormat === 'jpeg' ? 'jpg' : rawFormat;
  const filename = `${assetType}.${format}`;

  await fs.writeFile(getGamePath(gameId, filename), buffer);
  logger.info(`Saved base64 asset: ${gameId}/${filename}`);
}

// Save metadata (detection results, game settings, etc.)
export async function saveMetadata(gameId, metadata) {
  await verifyGameExists(gameId);

  // Load existing metadata to preserve createdAt
  const existingMetadata = await loadMetadata(gameId) || {};

  const finalMetadata = {
    ...existingMetadata,
    ...metadata,
    createdAt: existingMetadata.createdAt || new Date().toISOString(),
    gameId
  };

  await fs.writeFile(
    getGamePath(gameId, 'metadata.json'),
    JSON.stringify(finalMetadata, null, 2)
  );

  logger.info(`Saved metadata: ${gameId}/metadata.json`);

  // Automatically crop assets based on detection results
  if (metadata.detectionResults) {
    await cropImagesFromMetadata(gameId, metadata.detectionResults);
  }
}

export async function getMetadata(gameId) {
  return loadMetadata(gameId);
}

export async function getGameInfo(gameId) {
  await verifyGameExists(gameId);

  const metadata = await loadMetadata(gameId);
  const files = await fs.readdir(getGamePath(gameId));

  const assets = files
    .filter(file => file !== 'metadata.json')
    .map(file => ({
      type: path.parse(file).name,
      filename: file,
      url: `/uploads/${gameId}/${file}`
    }));

  return {
    metadata,
    assets,
    createdAt: (await fs.stat(getGamePath(gameId))).birthtime
  };
}

// Crop assets based on detection metadata
async function cropImagesFromMetadata(gameId, detectionResults) {
  const uploadImagePath = getGamePath(gameId, 'upload.png');

  if (!await fileExists(uploadImagePath)) {
    logger.warn(`upload.png not found for game ${gameId}, skipping cropping`);
    return;
  }

  logger.info(`Starting image cropping for game ${gameId}...`);

  const assetTypes = ['player', 'enemy', 'platform1', 'platform2', 'collectable', 'background'];

  await Promise.all(assetTypes.map(async (assetType) => {
    const detections = detectionResults[assetType];

    if (detections?.length > 0) {
      const { x1, y1, width, height } = detections[0];

      try {
        await sharp(uploadImagePath)
          .extract({ left: x1, top: y1, width, height })
          .toFile(getGamePath(gameId, `${assetType}.png`));

        logger.info(`Cropped ${assetType}.png (${width}x${height})`);
      } catch (error) {
        logger.error(`Failed to crop ${assetType}:`, error.message);
      }
    }
  }));

  logger.info(`Finished cropping images for game ${gameId}`);
}

export async function listGames() {
  const entries = await fs.readdir(UPLOADS_DIR, { withFileTypes: true });

  const games = await Promise.all(
    entries
      .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
      .map(async (entry) => {
        const gameId = entry.name;
        const metadata = await loadMetadata(gameId);

        if (!metadata) {
          logger.warn(`Skipping ${gameId}: no metadata.json`);
          return null;
        }

        // Find thumbnail (prefer start_wallpaper_enhanced, fallback to player_enhanced)
        const thumbnailCandidates = [
          'start_wallpaper_enhanced.png',
          'player_enhanced.png'
        ];

        let thumbnailUrl = null;
        for (const candidate of thumbnailCandidates) {
          if (await fileExists(getGamePath(gameId, candidate))) {
            thumbnailUrl = `/uploads/${gameId}/${candidate}`;
            break;
          }
        }

        return {
          gameId,
          gameName: metadata.gameName || null,
          createdAt: metadata.createdAt || null,
          hasMetadata: !!metadata.detectionResults,
          thumbnailUrl
        };
      })
  );

  // Filter out nulls and sort by creation date (newest first)
  return games
    .filter(Boolean)
    .sort((a, b) => {
      if (!a.createdAt) return 1;
      if (!b.createdAt) return -1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
}
