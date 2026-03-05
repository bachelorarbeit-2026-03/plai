import React, { useEffect, useRef, useState } from 'react';
import { createLogger } from '../../../utils/logger.js';

const logger = createLogger('RectangleVisualizer.jsx');
import aiModelPredictions from './aiModelPredictions.json';

const RectangleVisualizer = () => {
  const canvasRef = useRef(null);
  const [selectedModel, setSelectedModel] = useState('claude-sonnet');
  const [imageLoaded, setImageLoaded] = useState(false);
  const imageRef = useRef(null);

  // Background cycling state
  const backgrounds = [
    'src/pages/development/rectangle_visualizer/template_example_photo.png',
    'src/pages/development/rectangle_visualizer/template_example.png',
  ];
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const [backgroundImage, setBackgroundImage] = useState(backgrounds[0]);


  const modelButtons = [
    { id: 'claude-sonnet', label: 'Claude Sonnet 4.5'},
    { id: 'chatgpt-5', label: 'ChatGPT 5'},
    { id: 'grok', label: 'Grok'},
    { id: 'gemini-flash-latest', label: 'Gemini Flash Latest'},
    { id: 'gemini-pro', label: 'Gemini Pro 2.5'},
    { id: 'gemini-flash', label: 'Gemini Flash (Nano Banana)'},
    { separator: true, label: 'Second Test Run:' },
    { id: '2-gemini-flash', label: '2-Gemini Flash'},
    { id: '2-gemini-2.5-pro', label: '2-Gemini 2.5 Pro'},
    { id: '2-gemini-flash-image', label: '2-Gemini Flash Image'},
    { id: '2-claude-sonnet-4.5', label: '2-Claude Sonnet 4.5'},
    { id: '2-grok', label: '2-Grok'},
    { separator: true, label: 'Thick bezels run:' },
    { id: '3-gemini-flash', label: '3-Gemini Flash'},
    { id: '3-gemini-2.5-pro', label: '3-Gemini 2.5 Pro'},
    { separator: true, label: 'Uneven Image run:' },
    { id: '4-claude-sonnet-uneven-image', label: 'Claude Sonnet 4.5'},

  ];

  useEffect(() => {
    if (backgroundImage) {
      setImageLoaded(false); // ← ADDED THIS LINE
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
        setImageLoaded(true);
      };
      img.onerror = () => { // ← ADDED ERROR HANDLING
        logger.error('Failed to load image:', backgroundImage);
        setImageLoaded(false);
      };
      img.src = backgroundImage;
    }
  }, [backgroundImage]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    // Clear canvas
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, 1000, 700);

    // Draw a background image if loaded
    if (imageLoaded && imageRef.current) {
      ctx.drawImage(imageRef.current, 0, 0, 1000, 700);
    } else {
      // Draw a grid if no image
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 1000; i += 100) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 700);
        ctx.stroke();
      }
      for (let i = 0; i <= 700; i += 100) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(1000, i);
        ctx.stroke();
      }
    }

    // Draw rectangles
    const rects = aiModelPredictions[selectedModel];
    rects.forEach((rect) => {
      const width = rect.x2 - rect.x1;
      const height = rect.y2 - rect.y1;

      // Draw filled rectangle with transparency
      ctx.fillStyle = rect.color + '33';
      ctx.fillRect(rect.x1, rect.y1, width, height);

      // Draw border
      ctx.strokeStyle = rect.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(rect.x1, rect.y1, width, height);

      // Draw label with a background
      ctx.fillStyle = '#000000AA';
      ctx.fillRect(rect.x1 + 2, rect.y1 + 2, 150, 45);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px Arial';
      ctx.fillText(rect.name, rect.x1 + 5, rect.y1 + 20);

      ctx.font = '12px Arial';
      ctx.fillText(`${width}x${height}`, rect.x1 + 5, rect.y1 + 40);
    });

    // Draw border around canvas
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 1000, 700);

  }, [selectedModel, imageLoaded]);

  return (
      <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-3xl p-8 shadow-lg">

        <h2 className="text-3xl font-light text-slate-800 mb-2">AI Detection Comparison</h2>
        <p className="text-slate-600 mb-6">Compares how different AI models detected the rectangles</p>

        <div className="mb-6 flex gap-3 flex-wrap">
          {modelButtons.map((btn, index) => {
            if (btn.separator) {
              return (
                  <React.Fragment key={index}>
                    <div className="w-full border-t border-slate-300 my-3"></div>
                    <div className="w-full text-slate-600 text-xs mb-2 font-medium">{btn.label}</div>
                  </React.Fragment>
              );
            }

            return (
                <button
                    key={btn.id}
                    onClick={() => setSelectedModel(btn.id)}
                    className={`px-4 py-2 rounded-xl font-semibold transition-all text-sm ${
                        selectedModel === btn.id
                            ? `bg-orange-500 text-white shadow-lg shadow-orange-500/30`
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300'
                    }`}
                >
                  {btn.label}
                </button>
            );
          })}
        </div>


        <div className="bg-slate-100 rounded-2xl overflow-hidden mb-6 border border-slate-300 shadow-sm">
          <canvas
              ref={canvasRef}
              width={1000}
              height={700}
              className="w-full h-auto"
          />
        </div>

        <div className="flex gap-4 justify-center flex-wrap mb-6">
          <button
              onClick={() => {
                const nextIndex = (currentBgIndex + 1) % backgrounds.length;
                setCurrentBgIndex(nextIndex);
                setBackgroundImage(backgrounds[nextIndex]);
              }}
              className="px-8 py-4 bg-white border border-slate-300 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-50 transition-all hover:scale-105 shadow-sm"
          >
            Change Background ({currentBgIndex + 1}/{backgrounds.length})
          </button>
        </div>

      </div>
  );
};

export default RectangleVisualizer;