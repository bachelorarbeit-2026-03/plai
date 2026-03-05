/**
 * OpenCV Rectangle Detection Functions
 * Core algorithms for detecting colored rectangles in assets
 */

import { createLogger } from '../../../utils/logger.js';
import { areRectanglesSimilar } from './geometryUtils.js';

const logger = createLogger('rectangleDetection.js');

/**
 * Single-pass detection with spatial constraints
 * @param {cv.Mat} rgbImage - RGB image (before HSV conversion)
 * @param {Object} config - Color range configuration
 * @param {boolean} returnContours - Whether to return contours
 * @param {Object} aspectRatioConstraint - Aspect ratio constraint
 * @param {Object} spatialConstraint - Optional spatial region {x: [min, max], y: [min, max]}
 * @returns {Array} - Detected rectangles with confidence scores
 */
export const findRectanglesMultiPass = (rgbImage, config, returnContours = false, aspectRatioConstraint = null, spatialConstraint = null) => {
  const cv = window.cv;
  logger.debug(`Starting detection for ${config.name}, returnContours=${returnContours}`);

  // Extract ROI if spatial constraint provided
  let searchImage = rgbImage, offsetX = 0, offsetY = 0;
  if (spatialConstraint) {
    const x1 = Math.floor(rgbImage.cols * spatialConstraint.x[0]);
    const y1 = Math.floor(rgbImage.rows * spatialConstraint.y[0]);
    const x2 = Math.floor(rgbImage.cols * spatialConstraint.x[1]);
    const y2 = Math.floor(rgbImage.rows * spatialConstraint.y[1]);
    logger.debug(`Spatial constraint: searching region (${x1},${y1}) to (${x2},${y2}), size ${x2-x1}x${y2-y1}`);

    searchImage = rgbImage.roi(new cv.Rect(x1, y1, x2 - x1, y2 - y1));
    offsetX = x1;
    offsetY = y1;
  }

  const hsv = new cv.Mat();
  cv.cvtColor(searchImage, hsv, cv.COLOR_RGB2HSV);

  const rects = findRectanglesByColor(hsv, config, returnContours, aspectRatioConstraint);
  logger.debug(`Found ${rects.length} rectangles`);

  const allDetections = [];
  rects.forEach(rect => {
    rect.blurLevel = 'no-blur'; // Keep property for compatibility
    if (spatialConstraint) {
      rect.x1 += offsetX; rect.y1 += offsetY;
      rect.x2 += offsetX; rect.y2 += offsetY;
      rect.center_x += offsetX; rect.center_y += offsetY;
    }
    allDetections.push(rect);
  });

  hsv.delete();

  if (spatialConstraint) searchImage.delete();
  
  if (allDetections.length === 0) {
    logger.info('No detections found');
    return [];
  }

  // Vote: Group similar rectangles (simplified as we only have one pass now, but kept for robustness if multiple rects returned)
  const voted = [], used = new Set();
  for (let i = 0; i < allDetections.length; i++) {
    if (used.has(i)) continue;

    const votes = [allDetections[i]];
    used.add(i);

    for (let j = i + 1; j < allDetections.length; j++) {
      if (!used.has(j) && areRectanglesSimilar(allDetections[i], allDetections[j])) {
        votes.push(allDetections[j]);
        used.add(j);
        if (returnContours && allDetections[j].contour) {
          allDetections[j].contour.delete();
          delete allDetections[j].contour;
        }
      }
    }

    const best = votes.reduce((a, b) => a.area > b.area ? a : b);
    best.voteCount = votes.length;
    best.detectedIn = votes.map(v => v.blurLevel).join(', ');
    voted.push(best);
  }

  voted.sort((a, b) => b.voteCount !== a.voteCount ? b.voteCount - a.voteCount : b.area - a.area);
  logger.info(`Found ${voted.length} rectangles`);

  return voted.length > 0 ? [voted[0]] : [];
};

/**
 * Smart detection that handles dual-range colors (like red)
 * Returns rectangles with their contours for angle calculation
 * @param {cv.Mat} hsvImage - HSV color space image
 * @param {Object} config - Color range configuration
 * @param {boolean} returnContours - Whether to return contours for angle calculation
 * @param {Object} aspectRatioConstraint - Optional {min, max} aspect ratio constraint
 * @returns {Array} - Array of detected rectangles
 */
export const findRectanglesByColor = (hsvImage, config, returnContours = false, aspectRatioConstraint = null) => {
  const cv = window.cv;

  // Create mask for primary range
  const mask = new cv.Mat();
  cv.inRange(hsvImage,
    new cv.Mat(hsvImage.rows, hsvImage.cols, hsvImage.type(), [...config.lower, 0]),
    new cv.Mat(hsvImage.rows, hsvImage.cols, hsvImage.type(), [...config.upper, 255]),
    mask);

  // Add alternative range if provided (for red wrap-around)
  if (config.lowerAlt && config.upperAlt) {
    const maskAlt = new cv.Mat();
    cv.inRange(hsvImage,
      new cv.Mat(hsvImage.rows, hsvImage.cols, hsvImage.type(), [...config.lowerAlt, 0]),
      new cv.Mat(hsvImage.rows, hsvImage.cols, hsvImage.type(), [...config.upperAlt, 255]),
      maskAlt);
    cv.bitwise_or(mask, maskAlt, mask);
    maskAlt.delete();
  }

  // Clean noise
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3));
  cv.morphologyEx(mask, mask, cv.MORPH_CLOSE, kernel);

  const contours = new cv.MatVector(), hierarchy = new cv.Mat();
  cv.findContours(mask, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);

  const { min: minAspect = 0.2, max: maxAspect = 5 } = aspectRatioConstraint || {};
  const rectangles = [];

  for (let i = 0; i < contours.size(); i++) {
    const contour = contours.get(i);
    const area = cv.contourArea(contour);

    if (area >= 10000) {
      const approx = new cv.Mat();
      cv.approxPolyDP(contour, approx, 0.02 * cv.arcLength(contour, true), true);
      const cornerCount = approx.rows;

      if (cornerCount >= 4 && cornerCount <= 8) {
        const rect = cv.boundingRect(contour);
        const aspectRatio = rect.width / rect.height;

        if (aspectRatio >= minAspect && aspectRatio <= maxAspect) {
          rectangles.push({
            x1: rect.x, y1: rect.y,
            x2: rect.x + rect.width, y2: rect.y + rect.height,
            width: rect.width, height: rect.height,
            center_x: rect.x + Math.floor(rect.width / 2),
            center_y: rect.y + Math.floor(rect.height / 2),
            area, corners: cornerCount, aspectRatio,
            ...(returnContours && { contour: contour.clone() })
          });
        }
      }
      approx.delete();
    }
    contour.delete();
  }

  [mask, kernel, contours, hierarchy].forEach(m => m.delete());
  return rectangles.length > 0 ? [rectangles.sort((a, b) => b.area - a.area)[0]] : [];
};
