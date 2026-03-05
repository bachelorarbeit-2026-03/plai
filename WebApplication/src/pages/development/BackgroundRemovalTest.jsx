import React, { useState } from 'react';
import { removeBackground } from '../../services/serverApi.js';

const Control = ({ label, value, min, max, onChange, note }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-slate-700 mb-2">{label}: {value}</label>
        <input
            type="range" min={min} max={max} value={value}
            onChange={(e) => onChange(parseInt(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
        />
        <p className="text-xs text-slate-500 mt-1">{note}</p>
    </div>
);

const StepCard = ({ label, tag, image, checkerboard }) => (
    <div>
        <h4 className="text-sm font-medium text-slate-700 mb-2">
            <span className="font-bold mr-1">{tag}</span> {label}
        </h4>
        <div className={`rounded-lg p-4 border border-slate-200 shadow-sm ${checkerboard ? 'bg-checkerboard' : 'bg-slate-100'}`}>
            <img src={image} alt={label} className="w-full rounded" />
        </div>
    </div>
);

const BackgroundRemovalTest = () => {
    const [image, setImage] = useState(null);
    const [processed, setProcessed] = useState(null);
    const [mask, setMask] = useState(null);
    const [feathered, setFeathered] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const [threshold, setThreshold] = useState(245);
    const [feather, setFeather] = useState(2);

    const handleFile = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const res = ev.target?.result;
            if (typeof res === 'string') {
                setImage(res);
                setProcessed(null);
                setMask(null);
                setFeathered(null);
                setError(null);
            }
        };
        reader.readAsDataURL(file);
    };

    const runTest = async () => {
        if (!image) return;
        setLoading(true);
        setError(null);
        try {
            const res = await removeBackground(image, threshold, feather);
            if (res.result) setProcessed(res.result);
            if (res.mask) setMask(res.mask);
            if (res.feathered) setFeathered(res.feathered);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const hasSteps = processed || mask || feathered;

    return (
        <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-3xl p-8 shadow-lg">
            <style>{`
                .bg-checkerboard {
                    background-image:
                        linear-gradient(45deg, #e2e8f0 25%, transparent 25%),
                        linear-gradient(-45deg, #e2e8f0 25%, transparent 25%),
                        linear-gradient(45deg, transparent 75%, #e2e8f0 75%),
                        linear-gradient(-45deg, transparent 75%, #e2e8f0 75%);
                    background-size: 16px 16px;
                    background-position: 0 0, 0 8px, 8px -8px, -8px 0;
                }
            `}</style>

            <h3 className="text-2xl font-light text-slate-800 mb-6">Background Removal Test</h3>

            <input
                type="file" accept="image/*" onChange={handleFile}
                className="block w-full text-sm text-slate-600 mb-6
                    file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0
                    file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100 cursor-pointer"
            />

            <Control
                label="Color Threshold" value={threshold} min="0" max="250"
                onChange={setThreshold}
                note="Higher = stricter (only very white), Lower = less strict"
            />

            <Control
                label="Edge Feathering" value={feather} min="0" max="5"
                onChange={setFeather}
                note="Higher = softer edges, 0 = sharp edges"
            />

            <button
                onClick={runTest} disabled={!image || loading}
                className="w-full py-3 px-6 bg-blue-50 border border-blue-300 text-blue-700 rounded-lg font-medium hover:bg-blue-100 disabled:opacity-50 transition-all shadow-sm"
            >
                {loading ? 'Processing...' : 'Test Background Removal'}
            </button>

            {error && <div className="mt-4 p-4 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">{error}</div>}

            {(image || hasSteps) && (
                <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {image && <StepCard tag="(a)" label="Input" image={image} />}
                    {mask && <StepCard tag="(b)" label="Threshold + Flood Fill" image={mask} />}
                    {feathered && <StepCard tag="(c)" label="Feathering" image={feathered} />}
                    {processed && <StepCard tag="(d)" label="Result" image={processed} checkerboard />}
                </div>
            )}
        </div>
    );
};

export default BackgroundRemovalTest;
