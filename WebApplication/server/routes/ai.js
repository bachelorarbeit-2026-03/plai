import express from 'express';
import * as aiService from '../services/ai/aiService.js';
import { validateAiPrompt } from '../middleware/validation.js';
import { sendSuccess, errors } from '../utils/errorResponse.js';
import { createLogger } from '../utils/logger.js';

const router = express.Router();
const logger = createLogger('AIRoute');

router.post('/generate', validateAiPrompt, async (req, res) => {
    const { prompt, image, config } = req.body;

    try {
        logger.info('Generating AI content', { promptLength: prompt.length, hasImage: !!image });

        const result = await aiService.generateContent({
            prompt,
            image: image || null,
            config: config || {}
        });

        const response = {
            text: result.text,
            images: result.images,
            model: result.model
        };

        if (result.images.length > 0) {
            response.imageBase64 = result.images[0].data;
            response.mimeType = result.images[0].mimeType;
        }

        logger.info('AI generation complete', { model: result.model, imageCount: result.images.length });
        sendSuccess(res, response);
    } catch (err) {
        logger.error('AI generation error', { error: err.message });
        errors.internalError(res, err.message);
    }
});

export default router;
