import { GoogleGenAI } from '@google/genai';

export async function generateContent({ prompt, image = null, config = {} }) {
    if (!prompt) {
        throw new Error('Prompt is required');
    }

    const defaultConfig = {
        model: 'models/gemini-2.5-flash-image',
        responseModalities: ['TEXT', 'IMAGE'],
        aspectRatio: '1:1',
        imageSize: '1K',
    };

    const finalConfig = { ...defaultConfig, ...config };

    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const parts = [{ text: prompt }];

    if (image) {
        const images = Array.isArray(image) ? image : [image];

        for (const img of images) {
            const base64Data = img.split(',')[1] || img;
            const mimeType = img.match(/data:(.*?);/)?.[1] || 'image/jpeg';

            parts.push({
                inlineData: {
                    data: base64Data,
                    mimeType: mimeType
                }
            });
        }
    }

    const contents = [{ role: 'user', parts }];

    const generationConfig = {
        responseModalities: finalConfig.responseModalities,
        imageConfig: {
            aspectRatio: finalConfig.aspectRatio
        }
    };

    const stream = await genAI.models.generateContentStream({
        model: finalConfig.model,
        contents: contents,
        config: generationConfig,
    });

    let text = '';
    const images = [];

    for await (const chunk of stream) {
        const part = chunk.candidates?.[0]?.content?.parts?.[0];
        if (part?.text) {
            text += part.text;
        }
        if (part?.inlineData) {
            images.push({
                data: part.inlineData.data,
                mimeType: part.inlineData.mimeType || 'image/png'
            });
        }
    }

    return {
        text: text || 'No text generated.',
        images: images,
        model: finalConfig.model
    };
}
