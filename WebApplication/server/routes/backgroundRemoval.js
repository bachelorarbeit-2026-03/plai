import express from 'express';
import * as backgroundRemovalService from '../services/background_removal/backgroundRemovalService.js';
import { validateImageData } from '../middleware/validation.js';
import { sendSuccess } from '../utils/errorResponse.js';
import { base64ToBuffer, bufferToBase64 } from '../utils/imageUtils.js';
import { createLogger } from '../utils/logger.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();
const logger = createLogger('BackgroundRemovalRoute');

const removeBackground = async (req, res) => {
  const { imageData, threshold = 240, featherRadius = 2 } = req.body;
  logger.info('Testing background removal', { threshold, featherRadius });

  // Convert base64 to buffer
  const imageBuffer = base64ToBuffer(imageData);

  // Run flood-fill background removal and auto-crop (Python + OpenCV)
  const result = await backgroundRemovalService.removeBackgroundPython(imageBuffer, threshold, featherRadius);

  logger.info('Background removal complete');
  sendSuccess(res, {
    result: bufferToBase64(result.image),
    mask: result.mask ? bufferToBase64(result.mask) : null,
    feathered: result.feathered ? bufferToBase64(result.feathered) : null
  });
};

router.post(
  '/test',
  validateImageData,
  asyncHandler(removeBackground)
);

export default router;
