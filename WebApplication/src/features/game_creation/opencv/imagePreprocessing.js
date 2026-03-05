import { createLogger } from '../../../utils/logger.js';

const logger = createLogger('imagePreprocessing.js');

// White balance + brightness correction (Gray World + White Patch)
export const applyWhiteBalance = (image) => {
  const cv = window.cv;

  // Convert to RGB
  const rgb = image.channels() === 4 ? (() => {
    const temp = new cv.Mat();
    cv.cvtColor(image, temp, cv.COLOR_RGBA2RGB);
    return temp;
  })() : image;

  // Split channels and calculate Gray World color scales
  const channels = new cv.MatVector();
  cv.split(rgb, channels);

  const avgGray = [0, 1, 2].reduce((sum, i) => sum + cv.mean(channels.get(i))[0], 0) / 3;
  const colorScales = [0, 1, 2].map(i => avgGray / cv.mean(channels.get(i))[0]);

  // Find 95th percentile brightness for white point
  const gray = new cv.Mat();
  cv.cvtColor(rgb, gray, cv.COLOR_RGB2GRAY);

  const hist = new cv.Mat();
  const srcVec = new cv.MatVector();
  srcVec.push_back(gray);
  cv.calcHist(srcVec, [0], new cv.Mat(), hist, [256], [0, 256]);

  const totalPixels = gray.rows * gray.cols;
  let cumulativeCount = 0, percentile95 = 255;
  for (let i = 255; i >= 0 && cumulativeCount / totalPixels < 0.05; i--) {
    cumulativeCount += hist.data32F[i];
    percentile95 = i;
  }

  // Calculate final scales: color balance × brightness boost
  const brightnessBoost = percentile95 > 0 ? 255 / percentile95 : 1.0;
  const finalScales = colorScales.map(s => s * brightnessBoost);

  logger.debug(`Color scales: R=${colorScales[2].toFixed(2)}, G=${colorScales[1].toFixed(2)}, B=${colorScales[0].toFixed(2)}`);
  logger.debug(`Brightness boost: ${brightnessBoost.toFixed(2)}x (95th percentile was ${percentile95}, target 255)`);
  logger.debug(`Final scales: R=${finalScales[2].toFixed(2)}, G=${finalScales[1].toFixed(2)}, B=${finalScales[0].toFixed(2)}`);

  // Apply scaling to each channel
  [0, 1, 2].forEach(i => channels.get(i).convertTo(channels.get(i), -1, finalScales[i], 0));

  const balanced = new cv.Mat();
  cv.merge(channels, balanced);

  // Cleanup
  [gray, hist, srcVec].forEach(m => m.delete());
  channels.delete();
  if (image.channels() === 4) rgb.delete();

  return balanced;
};

// Edge-preserving smoothing to reduce noise
export const applyBilateralFilter = (image) => {
  const cv = window.cv;

  const rgb = image.channels() === 4 ? (() => {
    const temp = new cv.Mat();
    cv.cvtColor(image, temp, cv.COLOR_RGBA2RGB);
    return temp;
  })() : image;

  const filtered = new cv.Mat();
  cv.bilateralFilter(rgb, filtered, 2, 50, 50);
  logger.debug('Applied edge-preserving smoothing');

  if (image.channels() === 4) rgb.delete();
  return filtered;
};

export const preprocessImage = (image) => {
  logger.info('Preprocessing image...');

  const balanced = applyWhiteBalance(image);
  logger.info('White balance applied');

  const filtered = applyBilateralFilter(balanced);
  logger.info('Bilateral filter applied');

  balanced.delete();

  return filtered;
};

// Scale image down to max dimensions if needed
export const scaleDownImage = (imageDataUrl, maxWidth = 1000, maxHeight = 1000) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const { width, height } = img;

      // Check if scaling is needed
      if (width <= maxWidth && height <= maxHeight) {
        resolve(imageDataUrl);
        return;
      }

      // Calculate a scale factor to fit within maxWidth x maxHeight
      const scaleX = maxWidth / width;
      const scaleY = maxHeight / height;
      const scale = Math.min(scaleX, scaleY);

      const newWidth = Math.floor(width * scale);
      const newHeight = Math.floor(height * scale);

      logger.info(`Original: ${width}x${height} → Scaled: ${newWidth}x${newHeight}`);

      // Create canvas and scale
      const canvas = document.createElement('canvas');
      canvas.width = newWidth;
      canvas.height = newHeight;

      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, newWidth, newHeight);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to load image for scaling'));
    img.src = imageDataUrl;
  });
};
