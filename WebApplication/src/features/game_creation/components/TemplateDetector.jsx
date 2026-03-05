import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { createLogger } from '../../../utils/logger.js';
import CardModal from '../../../components/shared/CardModal.jsx';
import {
  isRectangleInside,
  blackoutRectangle,
  applyPerspectiveCorrection,
  findRectanglesByColor,
  findRectanglesMultiPass,
  detectAndCorrectOrientation,
  preprocessImage,
  generateSyntheticBoundingBox
} from '../opencv/index.js';
import { COLOR_RANGES, ASPECT_RATIO_CONSTRAINTS, SPATIAL_CONSTRAINTS, SPATIAL_RELATIONSHIPS, TYPICAL_OBJECT_SIZES } from '../../../config/constants.js';
import { IconCameraAi, IconTestPipe } from "@tabler/icons-react";
import plaiPointing from '@/components/assets/plai_robots/plai_magic.png';

const logger = createLogger('TemplateDetector.jsx');

const TemplateDetector = ({ imageData, onDetectionComplete, onClose, onBack, onTestLoading }) => {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [cvLoaded, setCvLoaded] = useState(false);
  const [detectionResults, setDetectionResults] = useState(null);
  const [warpedImage, setWarpedImage] = useState(null);
  const [visualizationSrc, setVisualizationSrc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [detectionTime, setDetectionTime] = useState(null);

  const canvasRef = useRef(null);
  const hiddenCanvasRef = useRef(null);

  // Create object URL for preview display
  useEffect(() => {
    if (imageData) {
      logger.info(`Received image: ${imageData.size} bytes, type: ${imageData.type}`);
      const url = URL.createObjectURL(imageData);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url); // Cleanup
    }
  }, [imageData]);

  // Check if OpenCV is loaded
  useEffect(() => {
    const checkCv = setInterval(() => {
      if (window.cv && window.cv.Mat) {
        clearInterval(checkCv);
        setCvLoaded(true);
        logger.info('OpenCV.js ready!');
      }
    }, 100);
    return () => clearInterval(checkCv);
  }, []);

  // Load image into canvas when ready, then detect
  useEffect(() => {
    if (!imageData || !hiddenCanvasRef.current || !cvLoaded) return;

    logger.info('Starting image processing...');

    const MAX_DIM = 1000;

    // Create a bitmap once and use canvas to scale
    createImageBitmap(imageData).then((bitmap) => {
      const { width, height } = bitmap;
      logger.info(`Original: ${width}x${height}`);

      // Calculate target dimensions
      const scale = Math.min(1, MAX_DIM / Math.max(width, height));
      const targetWidth = Math.floor(width * scale);
      const targetHeight = Math.floor(height * scale);

      if (scale < 1) logger.info(`Scaling to: ${targetWidth}x${targetHeight}`);

      // Use canvas scaling
      const canvas = hiddenCanvasRef.current;
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      bitmap.close(); // Free memory immediately

      logger.info(`Canvas ready: ${targetWidth}x${targetHeight}`);
      requestAnimationFrame(() => detectTemplate());
    }).catch((err) => {
      logger.error('Failed to process image:', err);
    });
  }, [imageData, cvLoaded]);

  const detectTemplate = () => {
    if (!cvLoaded || !window.cv || !hiddenCanvasRef.current) {
      logger.error('OpenCV or canvas not ready');
      return;
    }

    setIsLoading(true);

    try {
      const cv = window.cv;
      const t0 = performance.now();
      let img = cv.imread(hiddenCanvasRef.current);

      if (!img || img.rows === 0 || img.cols === 0) {
        throw new Error('Failed to load image');
      }

      const t1 = performance.now();
      logger.info(`cv.imread: ${(t1-t0).toFixed(0)}ms`);

      // Pre-processing
      const processedImg = preprocessImage(img);
      img.delete();
      img = processedImg;
      const t2 = performance.now();
      logger.info(`Preprocessing: ${(t2-t1).toFixed(0)}ms`);

      // Auto-rotation
      const orientedImg = detectAndCorrectOrientation(img, COLOR_RANGES);
      img.delete();
      img = orientedImg;
      const t3 = performance.now();
      logger.info(`Rotation: ${(t3-t2).toFixed(0)}ms`);

      // Perspective correction
      img = applyPerspectiveCorrectionToImage(img);
      const t4 = performance.now();
      logger.info(`Perspective: ${(t4-t3).toFixed(0)}ms`);

      // Detection
      const results = performTwoPassDetection(img);
      const t5 = performance.now();
      logger.info(`Detection: ${(t5-t4).toFixed(0)}ms`);
      logger.info(`Total: ${(t5-t0).toFixed(0)}ms`);
      setDetectionTime((t5-t0).toFixed(0));

      // Convert the warped image to base64 (store separately, not in results)
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = img.cols;
      tempCanvas.height = img.rows;
      cv.imshow(tempCanvas, img);
      const warpedImageData = tempCanvas.toDataURL('image/png');

      setDetectionResults(results);
      setWarpedImage(warpedImageData);
      visualizeDetection(img, results);

      img.delete();

    } catch (error) {
      logger.error('Detection error:', error);
      alert('Error: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const applyPerspectiveCorrectionToImage = (img) => {
    const cv = window.cv;
    const hsv = new cv.Mat();

    if (img.channels() === 4) {
      const rgb = new cv.Mat();
      cv.cvtColor(img, rgb, cv.COLOR_RGBA2RGB);
      cv.cvtColor(rgb, hsv, cv.COLOR_RGB2HSV);
      rgb.delete();
    } else {
      cv.cvtColor(img, hsv, cv.COLOR_RGB2HSV);
    }

    // Find the reference box for perspective correction (prioritize background)
    const referenceOrder = ['background', 'player', 'enemy', 'platform2', 'platform1', 'collectable'];
    for (const boxKey of referenceOrder) {
      const rects = findRectanglesByColor(hsv, COLOR_RANGES[boxKey], true, ASPECT_RATIO_CONSTRAINTS[boxKey]);
      if (rects.length > 0 && rects[0].contour) {
        logger.info(`Using ${boxKey} box as perspective reference`);
        const correctedImg = applyPerspectiveCorrection(img, rects[0].contour);
        rects[0].contour.delete();

        if (correctedImg) {
          img.delete();
          img = correctedImg;
          logger.info('Perspective corrected!');
        }
        break;
      }
    }

    hsv.delete();
    return img;
  };

  const performTwoPassDetection = (img) => {
    const cv = window.cv;
    const rgb = img.channels() === 4 ? (() => {
      const temp = new cv.Mat();
      cv.cvtColor(img, temp, cv.COLOR_RGBA2RGB);
      return temp;
    })() : img;

    // Pass 1: Multi-pass detection with spatial constraints
    logger.info('Pass 1: detection with spatial constraints');
    const firstPass = {};
    for (const [key, config] of Object.entries(COLOR_RANGES)) {
      firstPass[key] = findRectanglesMultiPass(rgb, config, false, ASPECT_RATIO_CONSTRAINTS[key], SPATIAL_CONSTRAINTS[key]);
      if (firstPass[key].length > 0) {
        const { width, height, aspectRatio, voteCount, detectedIn } = firstPass[key][0];
        logger.info(`${key}: Found box (${width}x${height}, AR=${aspectRatio.toFixed(2)}, votes=${voteCount}, in: ${detectedIn})`);
      }
    }

    // Detect nested boxes
    const nestedBoxes = [], parentBoxes = [];
    for (const [keyA, rectsA] of Object.entries(firstPass)) {
      if (rectsA.length === 0) continue;
      for (const [keyB, rectsB] of Object.entries(firstPass)) {
        if (keyA !== keyB && rectsB.length > 0 && isRectangleInside(rectsA[0], rectsB[0])) {
          logger.warn(`${keyA} is INSIDE ${keyB}!`);
          if (!nestedBoxes.includes(keyA)) nestedBoxes.push(keyA);
          if (!parentBoxes.includes(keyB)) parentBoxes.push(keyB);
        }
      }
    }

    // Pass 2: Re-detect nested boxes after blackout
    let results = firstPass;
    if (nestedBoxes.length > 0) {
      logger.info('Pass 2: re-detection after blackout');
      const workingImg = rgb.clone();

      parentBoxes.forEach(key => {
        logger.info(`Blacking out ${key} content`);
        blackoutRectangle(workingImg, firstPass[key][0]);
      });

      results = { ...firstPass };
      nestedBoxes.forEach(key => {
        logger.info(`Re-detecting ${key}...`);
        const newRects = findRectanglesMultiPass(workingImg, COLOR_RANGES[key], false, ASPECT_RATIO_CONSTRAINTS[key], SPATIAL_CONSTRAINTS[key]);
        results[key] = newRects;
        if (newRects.length > 0) logger.info(`${key}: Found at (${newRects[0].x1}, ${newRects[0].y1})`);
      });

      workingImg.delete();
    } else {
      logger.info('No nested boxes - using first pass results');
    }

    // Pass 3: Generate synthetic boxes for missing objects
    logger.info('Pass 3: synthetic boxes for missing objects');
    const missingObjects = Object.keys(COLOR_RANGES).filter(key => !results[key] || results[key].length === 0);
    missingObjects.forEach(key => logger.info(`${key}: Not detected`));

    if (missingObjects.length > 0) {
      logger.info(`Generating synthetic boxes for ${missingObjects.length} missing objects`);
      missingObjects.forEach(key => {
        const syntheticBox = generateSyntheticBoundingBox(key, results, SPATIAL_RELATIONSHIPS, TYPICAL_OBJECT_SIZES, rgb.cols, rgb.rows);
        if (syntheticBox) {
          logger.info(`${key}: Synthetic box generated (${syntheticBox.width}x${syntheticBox.height})`);
          results[key] = [syntheticBox];
        } else {
          logger.warn(`${key}: Could not generate synthetic box (no detected neighbors)`);
        }
      });
    }

    if (img.channels() === 4) rgb.delete();
    return results;
  };

  const visualizeDetection = (img, results) => {
    const cv = window.cv;
    if (!canvasRef.current) return;

    // Render the clean image to canvas first
    cv.imshow(canvasRef.current, img);

    // Draw overlays using Canvas 2D API for proper transparency
    const ctx = canvasRef.current.getContext('2d');

    Object.entries(results).forEach(([key, rectangles]) => {
      const config = COLOR_RANGES[key];
      if (!config) return;

      rectangles.forEach(rect => {
        const w = rect.x2 - rect.x1;
        const h = rect.y2 - rect.y1;
        const isSynthetic = rect.synthetic;

        // Transparent fill overlay
        ctx.fillStyle = config.color + '30';
        ctx.fillRect(rect.x1, rect.y1, w, h);

        // Border
        ctx.strokeStyle = config.color;
        ctx.lineWidth = isSynthetic ? 2 : 3;
        if (isSynthetic) {
          ctx.setLineDash([8, 4]);
        }
        ctx.strokeRect(rect.x1, rect.y1, w, h);
        ctx.setLineDash([]);

        // Checkmark in center
        const checkRadius = Math.min(w, h) * 0.15;
        const cx = rect.x1 + w / 2;
        const cy = rect.y1 + h / 2;

        // Circle background
        ctx.beginPath();
        ctx.arc(cx, cy, checkRadius + 2, 0, Math.PI * 2);
        ctx.fillStyle = config.color + 'CC';
        ctx.fill();

        // Checkmark stroke
        ctx.beginPath();
        ctx.moveTo(cx - checkRadius * 0.45, cy);
        ctx.lineTo(cx - checkRadius * 0.1, cy + checkRadius * 0.35);
        ctx.lineTo(cx + checkRadius * 0.45, cy - checkRadius * 0.35);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, checkRadius * 0.25);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Label above rectangle
        const label = isSynthetic ? `${config.name} (synthetic)` : config.name;
        ctx.font = 'bold 13px Arial';
        const labelW = ctx.measureText(label).width;
        ctx.fillStyle = '#000000AA';
        ctx.fillRect(rect.x1, rect.y1 - 22, labelW + 10, 20);
        ctx.fillStyle = config.color;
        ctx.fillText(label, rect.x1 + 5, rect.y1 - 7);
      });
    });

    setVisualizationSrc(canvasRef.current.toDataURL());
  };

  const blobToJpegBase64 = (blob) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(blob);
    });
  };

  const handleUseResultsWithAI = async () => {
    if (detectionResults && warpedImage && onDetectionComplete) {
      const originalBase64 = await blobToJpegBase64(imageData);
      onDetectionComplete(detectionResults, warpedImage, true, originalBase64);
    }
  };

  const handleTestLoadingClick = () => {
    if (onTestLoading) onTestLoading();
  };

  return (
    <CardModal
      title={<>{t('templateDetector.template')} <span className="font-semibold text-orange-500">{t('templateDetector.detection')}</span></>}
      icon={IconCameraAi}
      onClose={onClose}
      onBack={onBack}
      maxWidth="max-w-5xl"
      scrollable={true}
    >
      <div className="space-y-6">

            {!cvLoaded && (
                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 text-center">
                  <div className="inline-flex items-center gap-3 text-orange-400">
                    <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
                    <span>{t('templateDetector.loadingOpenCV')}</span>
                  </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/*<div className="bg-zinc-800/30 rounded-xl border border-zinc-700/50 p-4">
                <h3 className="text-sm font-medium text-zinc-400 mb-3">Your Image</h3>
                <img
                    src={previewUrl}
                    alt="Original"
                    className="w-full rounded-lg"
                />
              </div>*/}

              <div className="bg-zinc-800/30 rounded-xl border border-zinc-700/50 p-4">
                <h3 className="text-sm font-medium text-zinc-400 mb-3">
                  {isLoading ? t('templateDetector.detecting') : t('templateDetector.detectedDrawings')}
                  {detectionTime && !isLoading && (
                    <span className="ml-2 text-xs text-orange-400/70">({detectionTime}ms)</span>
                  )}
                </h3>
                {visualizationSrc ? (
                    <img src={visualizationSrc} alt="Detected" className="w-full rounded-lg" />
                ) : (
                    <div className="flex items-center justify-center h-64 bg-zinc-900/50 rounded-lg border border-zinc-800">
                      {isLoading ? (
                          <div className="text-center">
                            <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse mx-auto mb-2" />
                            <p className="text-zinc-500">{t('common.processing')}</p>
                          </div>
                      ) : (
                          <p className="text-zinc-500">{t('common.waiting')}</p>
                      )}
                    </div>
                )}
              </div>
            </div>

            <canvas ref={hiddenCanvasRef} style={{ display: 'none' }} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {detectionResults && (
              <div className="text-center mt-4">
                <p className="text-zinc-500 text-sm">
                  {t('templateDetector.instruction')}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-center">

              <button
                  onClick={handleUseResultsWithAI}
                  disabled={!detectionResults || Object.keys(COLOR_RANGES).some(key => !detectionResults[key] || detectionResults[key].length === 0)}
                  className="group relative px-12 py-2 bg-gradient-to-r from-orange-400 to-pink-400 text-white font-medium rounded-xl overflow-hidden transition-all hover:shadow-2xl hover:shadow-orange-500/30 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
                    <span className="relative flex items-center gap-6">
                        {t('templateDetector.enhanceButton')}
                        <img src={plaiPointing} alt="" className="h-16 w-auto" />
                    </span>
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-pink-300 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>

{/*              <button
                  onClick={handleTestLoadingClick}
                  className="px-6 py-4 bg-zinc-800 text-zinc-300 font-medium rounded-xl hover:bg-zinc-700 hover:text-white transition-all flex items-center gap-2"
                  title={t('templateDetector.testLoading')}
              >
                  {t('templateDetector.testLoading')}
              </button>*/}

      </div>
      </div>
    </CardModal>
  );
};

export default TemplateDetector;
