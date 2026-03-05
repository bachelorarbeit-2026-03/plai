import path from 'path';
import { promises as fs } from 'fs';
import { UPLOADS_DIR } from '../../config/constants.js';
import * as aiService from '../ai/aiService.js';
import * as backgroundRemovalService from '../background_removal/backgroundRemovalService.js';
import { bufferToBase64 } from '../../utils/imageUtils.js';
import { createLogger } from '../../utils/logger.js';

const logger = createLogger(import.meta.url);

export async function enhanceAssetsWithPrompts(gameId, promptsJson, options = {}) {
    const { backgroundRemoval = 'threshold', threshold = 245, featherRadius = 2 } = options;

    const gameDir = path.join(UPLOADS_DIR, gameId);
    const assetTypes = ['player', 'enemy', 'platform1', 'platform2', 'collectable', 'background'];

    logger.info(`Starting parallel batch processing for ${assetTypes.length} assets...`);

    const enhancementTasks = assetTypes.map(async (assetType) => {
        try {
            if (!promptsJson[assetType]) {
                logger.info(`No prompt for ${assetType}, skipping...`);
                return { assetType, success: false, reason: 'No prompt provided' };
            }

            const originalPath = path.join(gameDir, `${assetType}.png`);

            try {
                await fs.access(originalPath);
            } catch {
                logger.info(`File not found: ${assetType}.png, skipping...`);
                return { assetType, success: false, reason: 'File not found' };
            }

            const originalBuffer = await fs.readFile(originalPath);
            const originalBase64 = bufferToBase64(originalBuffer);

            logger.info(`Enhancing ${assetType}...`);

            // Configure image generation based on the asset type
            const config = {
                type: 'image'
            };

            if (assetType === 'background') {
                config.aspectRatio = '16:9';
                config.imageSize = '1K';
                logger.info('Using 16:9 aspect ratio for background (wider scrolling)');
            } else {
                config.imageSize = '512x512';
            }

            const result = await aiService.generateContent({
                prompt: promptsJson[assetType],
                image: originalBase64,
                config
            });

            if (result.images && result.images.length > 0) {
                const enhancedBase64 = result.images[0].data;
                let enhancedBuffer = Buffer.from(enhancedBase64, 'base64');

                // Apply background removal and auto-crop (skip for 'background' asset - keep it as-is)
                if (assetType === 'background') {
                    logger.info('Skipping background removal for background asset (keeping AI-generated image as-is for game)');
                } else if (backgroundRemoval === 'threshold') {
                    logger.info(`Removing background from ${assetType} (threshold: ${threshold}, feather: ${featherRadius}px)...`);
                    try {
                        const bgResult = await backgroundRemovalService.removeBackgroundPython(
                            enhancedBuffer,
                            threshold,
                            featherRadius
                        );
                        enhancedBuffer = bgResult.image;
                        logger.info(`Background removed and auto-cropped for ${assetType}`);
                    } catch (bgError) {
                        logger.error(`Background removal/crop failed for ${assetType}:`, bgError.message);
                        logger.info(`Continuing with original enhanced image for ${assetType}`);
                    }
                }

                // Save enhanced version
                const enhancedPath = path.join(gameDir, `${assetType}_enhanced.png`);
                await fs.writeFile(enhancedPath, enhancedBuffer);

                const bgNote = assetType === 'background' ? ' (without background removal, keeping original)' : '';
                logger.info(`Saved enhanced ${assetType}${bgNote}`);

                return { assetType, success: true, path: `${assetType}_enhanced.png` };
            } else {
                return { assetType, success: false, reason: 'No image generated' };
            }

        } catch (assetError) {
            logger.error(`Failed to enhance ${assetType}:`, assetError.message);
            return { assetType, success: false, reason: assetError.message };
        }
    });

    logger.info(`Waiting for all ${enhancementTasks.length} parallel AI requests...`);
    const settledResults = await Promise.allSettled(enhancementTasks);

    const results = {};
    settledResults.forEach((settledResult, index) => {
        const assetType = assetTypes[index];

        if (settledResult.status === 'fulfilled') {
            const result = settledResult.value;
            results[result.assetType] = {
                success: result.success,
                path: result.path,
                reason: result.reason
            };
        } else {
            logger.error(`Promise rejected for ${assetType}:`, settledResult.reason);
            results[assetType] = {
                success: false,
                reason: settledResult.reason?.message || 'Unknown error'
            };
        }
    });

    logger.info('Batch processing complete. Results:', results);
    return results;
}
