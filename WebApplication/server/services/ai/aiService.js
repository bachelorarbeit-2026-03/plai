import * as geminiService from './geminiService.js';

const AI_PROVIDER = process.env.AI_PROVIDER;

if (!AI_PROVIDER) {
    throw new Error('AI_PROVIDER environment variable is not set. Please add it to your .env file.');
}

// Routes to the configured AI provider
export async function generateContent({ prompt, image = null, config = {} }) {
    if (!prompt) {
        throw new Error('Prompt is required');
    }

    const providerConfig = translateConfig(config);

    let result;

    switch (AI_PROVIDER) {
        case 'gemini':
            result = await geminiService.generateContent({
                prompt,
                image,
                config: providerConfig
            });
            break;

        default:
            throw new Error(`Unknown AI provider: ${AI_PROVIDER}. Please set AI_PROVIDER environment variable.`);
    }

    return result;
}

function translateConfig(config) {
    const { type = 'text', aspectRatio, imageSize } = config;

    switch (AI_PROVIDER) {
        case 'gemini':
            return translateConfigForGemini(type, aspectRatio, imageSize);
        default:
            return {};
    }
}

function translateConfigForGemini(type, aspectRatio, imageSize) {
    const config = {
        model: 'gemini-2.5-flash-image',
        responseModalities: type === 'image' ? ['IMAGE'] : ['TEXT']
    };

    if (type === 'image') {
        if (aspectRatio) config.aspectRatio = aspectRatio;
        if (imageSize) config.imageSize = imageSize;
    }

    return config;
}

export function getProviderInfo() {
    const availableProviders = ['gemini']; // Add more as they're implemented
    return {
        provider: AI_PROVIDER,
        availableProviders
    };
}
