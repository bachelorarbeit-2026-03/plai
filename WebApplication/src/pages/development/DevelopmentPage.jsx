import React from 'react';
import RectangleVisualizer from './rectangle_visualizer/RectangleVisualizer.jsx';
import BackgroundRemovalTest from './BackgroundRemovalTest.jsx';
import AIGeneratorTest from './AIGeneratorTest.jsx';

// Route: /development
const DevelopmentPage = () => {
    return (
        <main className="max-w-6xl mx-auto px-6 py-16 space-y-12">
            <h2 className="text-3xl font-light text-slate-800 mb-2">Development Tools</h2>

            <AIGeneratorTest />
            <BackgroundRemovalTest />
            <RectangleVisualizer />
        </main>
    );
};

export default DevelopmentPage;
