import path from 'path';
import { promises as fs } from 'fs';
import { UPLOADS_DIR } from '../../config/constants.js';
import { TEMPLATE_ANALYSIS_PROMPT } from './prompts.js';
import * as aiService from '../ai/aiService.js';
import { bufferToBase64 } from '../../utils/imageUtils.js';
import { createLogger } from '../../utils/logger.js';

const logger = createLogger(import.meta.url);

export async function analyzeTemplateAndGeneratePrompts(gameId) {
    try {
        const gameDir = path.join(UPLOADS_DIR, gameId);

        // Read the complete warped template image
        const uploadPath = path.join(gameDir, 'upload.png');
        const uploadBuffer = await fs.readFile(uploadPath);
        const uploadBase64 = bufferToBase64(uploadBuffer);

        // Read metadata to understand which boxes are which
        const metadataPath = path.join(gameDir, 'metadata.json');
        const metadataContent = await fs.readFile(metadataPath, 'utf-8');
        const metadata = JSON.parse(metadataContent);

        // Call AI to analyze and generate prompts
        logger.info(`Analyzing template for game ${gameId}...`);
        const result = await aiService.generateContent({
            prompt: TEMPLATE_ANALYSIS_PROMPT,
            image: uploadBase64,
            config: {
                type: 'text'
            }
        });

        // Parse the JSON response
        let promptsJson;
        try {
            // Remove Markdown code blocks if present
            let jsonText = result.text.trim();
            jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            promptsJson = JSON.parse(jsonText);
        } catch (parseError) {
            logger.error('Failed to parse AI response as JSON:', result.text);
            throw new Error('AI did not return valid JSON');
        }

        logger.info('Generated prompts:', promptsJson);

        // Save friendly name and music selection to metadata if present
        if (promptsJson.name || promptsJson.music) {
            if (promptsJson.name) {
                metadata.gameName = promptsJson.name;
            }
            if (promptsJson.music) {
                metadata.music = promptsJson.music;
            }
            await fs.writeFile(metadataPath, JSON.stringify(metadata, null, 2));
            logger.info('Updated metadata with game name:', promptsJson.name, 'and music:', promptsJson.music);
        }

        // Save prompts to file for reference
        const promptsPath = path.join(gameDir, 'enhancement_prompts.json');
        await fs.writeFile(promptsPath, JSON.stringify(promptsJson, null, 2));

        return promptsJson;
    } catch (error) {
        logger.error('Analysis failed:', error);
        throw error;
    }
}
