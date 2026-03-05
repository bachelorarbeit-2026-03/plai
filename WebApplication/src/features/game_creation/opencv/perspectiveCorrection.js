/**
 * OpenCV Perspective Correction Functions
 * Corrects perspective distortion in assets
 */

import { createLogger } from '../../../utils/logger.js';
import { getCorners, orderPoints, calculateDistortion } from './geometryUtils.js';

const logger = createLogger('perspectiveCorrection.js');

/**
 * Apply perspective transform to correct image distortion
 * Takes a reference contour (e.g., player box) and warps the image to make it rectangular
 */
export const applyPerspectiveCorrection = (image, referenceContour) => {
  const cv = window.cv;

  let corners = getCorners(referenceContour);
  if (corners.length < 4) {
    logger.warn('Could not find 4 corners, skipping perspective correction');
    return null;
  }

  corners = orderPoints(corners);
  logger.debug('Detected corners:', corners);

  const distortion = calculateDistortion(corners);
  if (distortion < 1.0) {
    logger.info(`Distortion is very small (${distortion.toFixed(2)}% < 1%), skipping correction`);
    return null;
  }
  logger.info(`Distortion > 1% detected (${distortion.toFixed(2)}%), applying correction`);

  // Calculate max width and height from distorted corners
  const dist = (p1, p2) => Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  const maxWidth = Math.max(dist(corners[0], corners[1]), dist(corners[3], corners[2]));
  const maxHeight = Math.max(dist(corners[0], corners[3]), dist(corners[1], corners[2]));

  // Map distorted corners to perfect rectangle
  const minX = Math.min(...corners.map(c => c.x));
  const minY = Math.min(...corners.map(c => c.y));

  const srcPoints = cv.matFromArray(4, 1, cv.CV_32FC2, corners.flatMap(c => [c.x, c.y]));
  const dstPoints = cv.matFromArray(4, 1, cv.CV_32FC2, [
    minX, minY,
    minX + maxWidth, minY,
    minX + maxWidth, minY + maxHeight,
    minX, minY + maxHeight
  ]);

  const M = cv.getPerspectiveTransform(srcPoints, dstPoints);
  const corrected = new cv.Mat();
  cv.warpPerspective(image, corrected, M, new cv.Size(image.cols, image.rows), cv.INTER_LINEAR, cv.BORDER_CONSTANT, new cv.Scalar(255, 255, 255, 255));

  logger.info('Perspective corrected!');
  [srcPoints, dstPoints, M].forEach(m => m.delete());

  return corrected;
};
