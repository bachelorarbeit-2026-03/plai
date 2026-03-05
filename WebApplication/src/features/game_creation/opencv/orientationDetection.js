import { createLogger } from '../../../utils/logger.js';
import { findRectanglesByColor } from './rectangleDetection.js';

const logger = createLogger('orientationDetection.js');

/**
 * Rotate image by angle (0, 90, 180, 270)
 */
const rotateImage = (img, angle) => {
  if (angle === 0) return img.clone();

  const cv = window.cv;
  const radians = angle * Math.PI / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  const newWidth = Math.round(img.cols * cos + img.rows * sin);
  const newHeight = Math.round(img.cols * sin + img.rows * cos);

  const center = new cv.Point(img.cols / 2, img.rows / 2);
  const rotMatrix = cv.getRotationMatrix2D(center, -angle, 1.0);
  rotMatrix.doublePtr(0, 2)[0] += (newWidth / 2) - (img.cols / 2);
  rotMatrix.doublePtr(1, 2)[0] += (newHeight / 2) - (img.rows / 2);

  const rotated = new cv.Mat();
  cv.warpAffine(img, rotated, rotMatrix, new cv.Size(newWidth, newHeight), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255, 255, 255, 255));
  rotMatrix.delete();

  return rotated;
};

/**
 * Calculate orientation score based on object positions
 * Uses rectangle detection for accurate position information
 */
const calculateOrientationScore = (image, colorRanges) => {
  const cv = window.cv;
  const hsv = new cv.Mat();

  if (image.channels() === 4) {
    const rgb = new cv.Mat();
    cv.cvtColor(image, rgb, cv.COLOR_RGBA2RGB);
    cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
    rgb.delete();
  } else {
    cv.cvtColor(image, hsv, cv.COLOR_RGB2HSV);
  }

  const backgroundRects = findRectanglesByColor(hsv, colorRanges.background, false);
  const playerRects = findRectanglesByColor(hsv, colorRanges.player, false);
  hsv.delete();

  let score = 0;

  // Background should be on right side
  if (backgroundRects.length > 0) {
    const bgCenterX = backgroundRects[0].center_x / image.cols;
    if (bgCenterX > 0.5) score += (bgCenterX - 0.5) * 100;
  }

  // Player should be in top-left quadrant
  if (playerRects.length > 0) {
    const { center_x, center_y } = playerRects[0];
    const normX = center_x / image.cols;
    const normY = center_y / image.rows;

    if (normX < 0.5 && normY < 0.5) {
      score += 50 + (0.5 - normX) * 20 + (0.5 - normY) * 20;
    }
  }

  return score;
};

// Try all 4 rotations on a downsampled copy, apply best to the original
export const detectAndCorrectOrientation = (img, colorRanges, downsampleSize = 650) => {
  const cv = window.cv;

  // Downsample for faster detection
  let testImg = img;
  let isDownsampled = false;

  const maxDim = Math.max(img.cols, img.rows);
  if (maxDim > downsampleSize) {
    const scale = downsampleSize / maxDim;
    const newWidth = Math.round(img.cols * scale);
    const newHeight = Math.round(img.rows * scale);

    testImg = new cv.Mat();
    cv.resize(img, testImg, new cv.Size(newWidth, newHeight), 0, 0, cv.INTER_LINEAR);
    isDownsampled = true;

    logger.debug(`Downsampled for orientation: ${img.cols}x${img.rows} -> ${newWidth}x${newHeight}`);
  }

  // Try each rotation
  const rotations = [0, 90, 180, 270];
  let bestRotation = 0, bestScore = -1;

  for (const angle of rotations) {
    const rotated = rotateImage(testImg, angle);
    const score = calculateOrientationScore(rotated, colorRanges);
    logger.debug(`${angle}°: score = ${score.toFixed(2)}`);

    if (score > bestScore) {
      bestScore = score;
      bestRotation = angle;
    }

    rotated.delete();
  }

  if (isDownsampled) {
    testImg.delete();
  }

  // Apply to full-res image
  logger.info(`Best rotation: ${bestRotation}° (score: ${bestScore.toFixed(2)})`);
  return rotateImage(img, bestRotation);
};
