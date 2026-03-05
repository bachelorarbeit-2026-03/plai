// Convert to RGB (always returns new Mat)

export const ensureRGB = (image) => {
  const cv = window.cv;
  const rgb = new cv.Mat();

  if (image.channels() === 4) {
    cv.cvtColor(image, rgb, cv.COLOR_RGBA2RGB);
  } else {
    image.copyTo(rgb);
  }

  return rgb;
};

// Convert to HSV
export const toHSV = (image) => {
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

  return hsv;
};

/**
 * Check if rect1 is completely inside rect2
 */
export const isRectangleInside = (rect1, rect2) => {
  return rect1.x1 >= rect2.x1 &&
      rect1.y1 >= rect2.y1 &&
      rect1.x2 <= rect2.x2 &&
      rect1.y2 <= rect2.y2;
};

/**
 * Black out a rectangular area in an image by filling it with black
 */
export const blackoutRectangle = (image, rect) => {
  const cv = window.cv;
  const rectMat = new cv.Rect(rect.x1, rect.y1, rect.width, rect.height);
  const roi = image.roi(rectMat);
  roi.setTo(new cv.Scalar(0, 0, 0, 255));
  roi.delete();
};

/**
 * Order points in clockwise order: top-left, top-right, bottom-right, bottom-left
 */
export const orderPoints = (points) => {
  // Sort by y-coordinate
  const sorted = points.sort((a, b) => a.y - b.y);

  // Top two points
  const top = sorted.slice(0, 2).sort((a, b) => a.x - b.x);
  // Bottom two points
  const bottom = sorted.slice(2, 4).sort((a, b) => a.x - b.x);

  return [
    top[0],      // top-left
    top[1],      // top-right
    bottom[1],   // bottom-right
    bottom[0]    // bottom-left
  ];
};

/**
 * Extract 4 corners from a contour
 */
export const getCorners = (contour) => {
  const cv = window.cv;

  // Approximate the contour to get corners
  const epsilon = 0.02 * cv.arcLength(contour, true);
  const approx = new cv.Mat();
  cv.approxPolyDP(contour, approx, epsilon, true);

  const corners = [];
  for (let i = 0; i < approx.rows; i++) {
    corners.push({
      x: approx.data32S[i * 2],
      y: approx.data32S[i * 2 + 1]
    });
  }

  approx.delete();

  // If we don't have exactly 4 corners, use minAreaRect
  if (corners.length !== 4) {
    const rotatedRect = cv.minAreaRect(contour);
    const vertices = cv.RotatedRect.points(rotatedRect);
    return vertices.map(v => ({ x: v.x, y: v.y }));
  }

  return corners;
};

/**
 * Calculate how distorted a quadrilateral is by comparing opposite sides
 * Returns the maximum percentage difference between opposite sides
 */
export const calculateDistortion = (corners) => {
  // Calculate distance between points
  const distance = (p1, p2) => {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  };

  // Measure all 4 sides
  const top = distance(corners[0], corners[1]);      // top-left to top-right
  const right = distance(corners[1], corners[2]);    // top-right to bottom-right
  const bottom = distance(corners[2], corners[3]);   // bottom-right to bottom-left
  const left = distance(corners[3], corners[0]);     // bottom-left to top-left

  // Compare opposite sides (top vs bottom, left vs right)
  const horizontalDiff = Math.abs(top - bottom) / Math.max(top, bottom);
  const verticalDiff = Math.abs(left - right) / Math.max(left, right);

  // Return maximum difference as percentage
  return Math.max(horizontalDiff, verticalDiff) * 100;
};

// Check if two rects are roughly the same position and size
export const areRectanglesSimilar = (rect1, rect2, threshold = 50) => {
  // Check if centers are close
  const centerDist = Math.sqrt(
    Math.pow(rect1.center_x - rect2.center_x, 2) +
    Math.pow(rect1.center_y - rect2.center_y, 2)
  );

  // Check if sizes are similar (within 30%)
  const widthRatio = Math.max(rect1.width, rect2.width) / Math.min(rect1.width, rect2.width);
  const heightRatio = Math.max(rect1.height, rect2.height) / Math.min(rect1.height, rect2.height);

  return centerDist < threshold && widthRatio < 1.3 && heightRatio < 1.3;
};
