import { cleanBase64 } from '../utils/imageUtils.js';

const validationError = (res, message, statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    error: message
  });
};

export const validateGameId = (req, res, next) => {
  const { gameId } = req.params;

  if (!gameId) {
    return validationError(res, 'Game ID is required');
  }

  // Allow alphanumeric, hyphens, underscores
  if (!/^[a-zA-Z0-9_-]+$/.test(gameId)) {
    return validationError(res, 'Invalid game ID format');
  }

  // Prevent path traversal attempts
  if (gameId.includes('..') || gameId.includes('/') || gameId.includes('\\')) {
    return validationError(res, 'Invalid game ID: path traversal detected');
  }

  next();
};

export const validateAssetType = (req, res, next) => {
  const { assetType } = req.body;

  const allowedAssetTypes = [
    'player', 'enemy', 'platform1', 'platform2', 'collectable', 'background', 'upload', 'original'
  ];

  if (!assetType) {
    return validationError(res, 'Asset type is required');
  }

  if (!allowedAssetTypes.includes(assetType)) {
    return validationError(res, `Invalid asset type. Allowed: ${allowedAssetTypes.join(', ')}`);
  }

  next();
};

export const validateImageData = (req, res, next) => {
  const { imageData } = req.body;

  if (!imageData) {
    return validationError(res, 'Image data is required');
  }

  // Check if it's a data URI or raw base64
  const isDataUri = imageData.startsWith('data:image/');
  const base64Data = cleanBase64(imageData);
  const isBase64 = /^[A-Za-z0-9+/=]+$/.test(base64Data);

  if (!isDataUri && !isBase64) {
    return validationError(res, 'Invalid image data format');
  }

  // Check size (limit to 50MB)
  const sizeInBytes = (base64Data.length * 3) / 4;
  const maxSize = 50 * 1024 * 1024;

  if (sizeInBytes > maxSize) {
    return validationError(res, 'Image size exceeds 50MB limit', 413);
  }

  next();
};

export const validateAiPrompt = (req, res, next) => {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    return validationError(res, 'Prompt is required and must be a string');
  }

  if (prompt.trim().length === 0) {
    return validationError(res, 'Prompt cannot be empty');
  }

  if (prompt.length > 10000) {
    return validationError(res, 'Prompt exceeds maximum length of 10000 characters');
  }

  next();
};

export const sanitizeMetadata = (req, res, next) => {
  const metadata = req.body.hasOwnProperty('metadata') ? req.body.metadata : req.body;

  if (!metadata || typeof metadata !== 'object') {
    return validationError(res, 'Metadata is required and must be an object');
  }

  // Remove potentially dangerous properties
  ['__proto__', 'constructor', 'prototype'].forEach(prop => delete metadata[prop]);

  next();
};
