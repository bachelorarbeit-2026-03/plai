import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/loading_screens/LoadingSpinner.jsx';

const AIGeneratorTest = () => {
    const [prompt, setPrompt] = useState('');
    const [inputImage, setInputImage] = useState('');
    const [textResult, setTextResult] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [aiModel, setAiModel] = useState('gemini-2.5-flash-image');

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file?.type.startsWith('image/')) {
            alert('Please select an image file');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (event) => {
            if (typeof event.target.result === 'string') {
                setInputImage(event.target.result);
            }
        };
        reader.readAsDataURL(file);
    };

    const generate = async () => {
        if (!prompt.trim()) return;
        
        setLoading(true);
        setTextResult('');
        setImageUrl('');

        try {
            const response = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, image: inputImage || null }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Server error');
            }

            const data = await response.json();

            let newImageUrl = '';
            if (data.imageBase64) {
                const blob = new Blob(
                    [Uint8Array.from(atob(data.imageBase64), c => c.charCodeAt(0))],
                    { type: data.mimeType || 'image/png' }
                );
                newImageUrl = URL.createObjectURL(blob);
            }

            setTextResult(data.text || 'No text returned.');
            if (data.model) setAiModel(data.model);
            setImageUrl(newImageUrl);
            
        } catch (err) {
            setTextResult(`Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        return () => { 
            if (imageUrl) URL.revokeObjectURL(imageUrl); 
        };
    }, [imageUrl]);

    return (
        <div className="bg-white/90 backdrop-blur-sm border border-slate-200 rounded-3xl p-8 shadow-lg">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-medium text-slate-800">AI Generator Test</h2>
                <div className="bg-blue-50 rounded-lg border border-blue-300 px-3 py-1 flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-blue-700 font-mono">{aiModel}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm text-slate-600 mb-2">Input Image (Optional)</label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-500 file:text-white hover:file:bg-blue-600 cursor-pointer"
                        />
                        {inputImage && (
                            <img
                                src={inputImage}
                                alt="Input"
                                className="mt-3 max-h-32 rounded border border-slate-300 shadow-sm"
                            />
                        )}
                    </div>

                    <div>
                        <label className="block text-sm text-slate-600 mb-2">Prompt</label>
                        <textarea
                            className="w-full p-3 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-sm shadow-sm"
                            rows={4}
                            placeholder="Describe what to generate..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                        <button
                            onClick={generate}
                            disabled={loading}
                            className="mt-3 w-full py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-medium rounded-lg hover:shadow-lg hover:shadow-blue-500/30 transition disabled:opacity-50 text-sm"
                        >
                            {loading ? 'Generating...' : 'Generate'}
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 h-full flex flex-col shadow-sm">
                        <h3 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">Output</h3>
                        {loading ? (
                            <div className="flex-1 flex items-center justify-center">
                                <LoadingSpinner message="Processing..." variant="inline" />
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {textResult && <pre className="text-xs text-green-700 whitespace-pre-wrap font-mono">{textResult}</pre>}
                                {imageUrl && <img src={imageUrl} alt="Generated" className="w-full rounded border border-slate-300 shadow-sm" />}
                                {!textResult && !imageUrl && (
                                    <p className="text-slate-400 text-sm text-center italic my-auto">Results will appear here</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AIGeneratorTest;