/**
 * OpenCV Synthetic Bounding Box Generation
 * Generates synthetic bounding boxes for missing objects based on spatial relationships
 */

import { createLogger } from '../../../utils/logger.js';

const logger = createLogger('syntheticBoxGeneration.js');

/**
 * Generate a synthetic bounding box for a missing object based on detected neighbors
 * Uses spatial relationships to predict position AND scales based on neighbor's actual size
 * @param {string} missingObjectKey - The key of the object that wasn't detected
 * @param {Object} detectedObjects - Map of detected objects { key: [rectangles] }
 * @param {Object} spatialRelationships - Spatial relationship configuration
 * @param {Object} typicalSizes - Typical object sizes (normalized)
 * @param {number} imageWidth - Width of the image
 * @param {number} imageHeight - Height of the image
 * @returns {Object|null} - Synthetic rectangle with same format as detected rectangles, or null
 */
export const generateSyntheticBoundingBox = (missingObjectKey, detectedObjects, spatialRelationships, typicalSizes, imageWidth, imageHeight) => {
  const relationships = spatialRelationships[missingObjectKey];

  if (!relationships || relationships.length === 0) {
    logger.info(`No relationships defined for ${missingObjectKey}`);
    return null;
  }

  // Try each relationship in order until we find a detected neighbor
  for (const rel of relationships) {
    const neighbor = detectedObjects[rel.relativeTo];

    if (!neighbor || neighbor.length === 0) {
      continue; // Neighbor isn't detected, try next relationship
    }

    const neighborRect = neighbor[0];

    // Get typical sizes for both objects
    const typicalSizeMissing = typicalSizes[missingObjectKey];
    const typicalSizeNeighbor = typicalSizes[rel.relativeTo];

    if (!typicalSizeMissing || !typicalSizeNeighbor) {
      logger.info(`Missing typical size for ${missingObjectKey} or ${rel.relativeTo}`);
      continue;
    }

    // Calculate scale factor from neighbor's actual size vs typical size
    const neighborTypicalWidth = typicalSizeNeighbor.width * imageWidth;
    const neighborTypicalHeight = typicalSizeNeighbor.height * imageHeight;

    const scaleX = neighborRect.width / neighborTypicalWidth;
    const scaleY = neighborRect.height / neighborTypicalHeight;

    logger.debug(`Scale analysis for ${rel.relativeTo}:`);
    logger.debug(`  Typical size: ${neighborTypicalWidth.toFixed(0)}x${neighborTypicalHeight.toFixed(0)} px`);
    logger.debug(`  Actual size: ${neighborRect.width}x${neighborRect.height} px`);
    logger.debug(`  Scale factors: X=${scaleX.toFixed(3)}, Y=${scaleY.toFixed(3)}`);

    // Calculate the normalized center position of a neighbor (actual detected position)
    const neighborCenterX = neighborRect.center_x / imageWidth;
    const neighborCenterY = neighborRect.center_y / imageHeight;

    // Apply offset scaled by the detection scale (use scaleX for X offset, scaleY for Y offset)
    const predictedCenterX = neighborCenterX + (rel.offsetX.value * scaleX);
    const predictedCenterY = neighborCenterY + (rel.offsetY.value * scaleY);

    logger.debug('Position calculation:');
    logger.debug(`  Neighbor actual center: (${(neighborCenterX * 100).toFixed(1)}%, ${(neighborCenterY * 100).toFixed(1)}%)`);
    logger.debug(`  Offset (scaled): (${(rel.offsetX.value * scaleX * 100).toFixed(1)}%, ${(rel.offsetY.value * scaleY * 100).toFixed(1)}%)`);

    // Calculate dimensions in pixels, using separate X and Y scales
    const width = Math.round(typicalSizeMissing.width * imageWidth * scaleX);
    const height = Math.round(typicalSizeMissing.height * imageHeight * scaleY);
    const centerX = Math.round(predictedCenterX * imageWidth);
    const centerY = Math.round(predictedCenterY * imageHeight);

    // Calculate bounding box corners
    const x1 = Math.max(0, centerX - Math.floor(width / 2));
    const y1 = Math.max(0, centerY - Math.floor(height / 2));
    const x2 = Math.min(imageWidth, x1 + width);
    const y2 = Math.min(imageHeight, y1 + height);

    const syntheticRect = {
      x1,
      y1,
      x2,
      y2,
      width: x2 - x1,
      height: y2 - y1,
      center_x: Math.round((x1 + x2) / 2),
      center_y: Math.round((y1 + y2) / 2),
      area: (x2 - x1) * (y2 - y1),
      corners: 4,
      aspectRatio: (x2 - x1) / (y2 - y1),
      synthetic: true,  // Flag to indicate this is an estimated box
      inferredFrom: rel.relativeTo,
      scaleX: scaleX,  // Store the scale factors used
      scaleY: scaleY
    };

    logger.info(`Generated synthetic box for ${missingObjectKey} from ${rel.relativeTo}:`);
    logger.debug(`  Neighbor center: (${(neighborCenterX * 100).toFixed(1)}%, ${(neighborCenterY * 100).toFixed(1)}%)`);
    logger.debug(`  Predicted center: (${(predictedCenterX * 100).toFixed(1)}%, ${(predictedCenterY * 100).toFixed(1)}%) = (${centerX}, ${centerY}) px`);
    logger.debug(`  Scaled size: ${width}x${height} (typical: ${Math.round(typicalSizeMissing.width * imageWidth)}x${Math.round(typicalSizeMissing.height * imageHeight)}, scaleX: ${scaleX.toFixed(3)}, scaleY: ${scaleY.toFixed(3)})`);
    logger.debug(`  Box: [${x1}, ${y1}] to [${x2}, ${y2}]`);

    return syntheticRect;
  }

  logger.info(`No detected neighbors found for ${missingObjectKey}`);
  return null;
};
