import path from 'path';
import { promises as fs } from 'fs';
import { UPLOADS_DIR } from '../../config/constants.js';
import { PLAYER_STATE_PROMPTS } from './prompts.js';
import * as aiService from '../ai/aiService.js';
import * as backgroundRemovalService from '../background_removal/backgroundRemovalService.js';
import { bufferToBase64 } from '../../utils/imageUtils.js';
import { createLogger } from '../../utils/logger.js';

const logger = createLogger(import.meta.url);

export async function generatePlayerStates(gameId, options = {}) {
    const { threshold = 245, featherRadius = 2 } = options;

    try {
        const gameDir = path.join(UPLOADS_DIR, gameId);
        const playerEnhancedPath = path.join(gameDir, 'player_enhanced.png');

        // Check if an enhanced player exists
        try {
            await fs.access(playerEnhancedPath);
        } catch {
            logger.info('Enhanced player not found, skipping state generation');
            return {
                jumped: { success: false, reason: 'Enhanced player not found' },
                falling: { success: false, reason: 'Enhanced player not found' }
            };
        }

        const playerBuffer = await fs.readFile(playerEnhancedPath);
        const playerBase64 = bufferToBase64(playerBuffer);

        // Generate both states in parallel
        const stateTasks = Object.entries(PLAYER_STATE_PROMPTS).map(async ([stateName, prompt]) => {
            try {
                const result = await aiService.generateContent({
                    prompt,
                    image: playerBase64,
                    config: {
                        type: 'image',
                        imageSize: '512x512'
                    }
                });

                if (result.images && result.images.length > 0) {
                    let stateBuffer = Buffer.from(result.images[0].data, 'base64');

                    logger.info(`Removing background from ${stateName}...`);
                    try {
                        const bgResult = await backgroundRemovalService.removeBackgroundPython(
                            stateBuffer,
                            threshold,
                            featherRadius
                        );
                        stateBuffer = bgResult.image;
                        logger.info(`Background removed and cropped for ${stateName}`);
                    } catch (bgError) {
                        logger.error(`Background removal failed for ${stateName}:`, bgError.message);
                    }

                    // Save the state texture with _enhanced suffix
                    const statePath = path.join(gameDir, `player_${stateName}_enhanced.png`);
                    await fs.writeFile(statePath, stateBuffer);

                    logger.info(`Saved ${stateName} state`);

                    return { stateName, success: true, path: `player_${stateName}_enhanced.png` };
                } else {
                    return { stateName, success: false, reason: 'No image generated' };
                }
            } catch (error) {
                logger.error(`Failed to generate ${stateName}:`, error.message);
                return { stateName, success: false, reason: error.message };
            }
        });

        const settledResults = await Promise.allSettled(stateTasks);

        const results = {};
        settledResults.forEach((settledResult, index) => {
            const stateName = Object.keys(PLAYER_STATE_PROMPTS)[index];

            if (settledResult.status === 'fulfilled') {
                const result = settledResult.value;
                results[result.stateName] = {
                    success: result.success,
                    path: result.path,
                    reason: result.reason
                };
            } else {
                results[stateName] = {
                    success: false,
                    reason: settledResult.reason?.message || 'Unknown error'
                };
            }
        });

        logger.info('State generation complete:', results);
        return results;

    } catch (error) {
        logger.error('Failed to generate player states:', error.message);
        return {
            jumped: { success: false, reason: error.message },
            falling: { success: false, reason: error.message }
        };
    }
}
