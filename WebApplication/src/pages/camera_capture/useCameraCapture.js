import {useCallback, useEffect, useRef, useState} from 'react';
import {CAMERA_SETTINGS} from '../../config/constants.js';
import {createLogger} from '../../utils/logger.js';

const logger = createLogger('useCameraCapture.js');

export const useCameraCapture = () => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Setup video stream when camera opens
  useEffect(() => {
    if (streamRef.current && videoRef.current && isCameraOpen) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play()
          .then(() => setIsLoading(false))
          .catch((err) => {
            logger.error('Failed to start video', err);
            setError('Failed to start video preview');
          });
      };
    }
  }, [isCameraOpen]);

  // Prevent body scroll when the camera is open
  useEffect(() => {
    if (isCameraOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isCameraOpen]);

  const openCamera = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: {ideal: 1920},
          height: {ideal: 1080}
        },
        audio: false
      });
      setIsCameraOpen(true);
    } catch (err) {
      logger.error('Camera access error:', err);
      setError(`Cannot access camera: ${err.message}`);
      setIsLoading(false);
    }
  }, []);

  const closeCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  }, []);

  const capturePhoto = useCallback(async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    try {
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;
      const targetAspect = CAMERA_SETTINGS.A4_ASPECT_RATIO;

      // Calculate crop dimensions to match the A4 aspect ratio
      let cropWidth, cropHeight, offsetX, offsetY;
      const videoAspect = videoWidth / videoHeight;

      if (videoAspect > targetAspect) {
        // Video is wider than target - crop width
        cropHeight = videoHeight;
        cropWidth = videoHeight * targetAspect;
        offsetX = (videoWidth - cropWidth) / 2;
        offsetY = 0;
      } else {
        // Video is taller than target - crop height
        cropWidth = videoWidth;
        cropHeight = videoWidth / targetAspect;
        offsetX = 0;
        offsetY = (videoHeight - cropHeight) / 2;
      }

      canvas.width = cropWidth;
      canvas.height = cropHeight;

      // Draw the cropped portion
      canvas.getContext('2d').drawImage(
        video,
        offsetX, offsetY, cropWidth, cropHeight,  // Source rectangle
        0, 0, cropWidth, cropHeight              // Destination rectangle
      );

      // Convert to Blob
      canvas.toBlob((blob) => {
        if (blob) {
          setCapturedPhoto(blob);
          closeCamera();
        } else {
          logger.error('Failed to create blob from canvas');
          setError('Failed to process image');
        }
      }, 'image/png');
    } catch (err) {
      logger.error('Capture error:', err);
      setError('Failed to capture photo');
    }
  }, [closeCamera]);

  return {
    isCameraOpen,
    capturedPhoto,
    isLoading,
    error,
    videoRef,
    canvasRef,
    openCamera,
    closeCamera,
    capturePhoto
  };
};
