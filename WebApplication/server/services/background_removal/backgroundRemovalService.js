import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createLogger } from '../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logger = createLogger(import.meta.url);

let pythonProcess = null;
let pythonReady = false;
let requestQueue = [];

function startPythonServer() {
    if (pythonProcess) return;

    const scriptPath = path.join(__dirname, 'background_removal_server.py');

    // Use venv Python if available, otherwise fall back to system Python
    const isWindows = process.platform === 'win32';
    const venvPaths = isWindows
        ? [path.resolve(__dirname, '../../../.venv/Scripts/python.exe')]
        : [
            path.resolve(__dirname, '../../../venv/bin/python'),
            path.resolve(__dirname, '../../../.venv/bin/python')
          ];

    let pythonCmd = null;

    for (const venvPython of venvPaths) {
        try {
            fs.accessSync(venvPython);
            pythonCmd = venvPython;
            logger.info(`Using venv Python: ${venvPython}`);
            break;
        } catch {
            // Continue to next path
        }
    }

    if (!pythonCmd) {
        pythonCmd = isWindows ? 'python' : 'python3';
        logger.info('Using system Python');
    }

    logger.info('Starting persistent Python background removal server...');
    pythonProcess = spawn(pythonCmd, [scriptPath]);

    let buffer = '';

    pythonProcess.stdout.on('data', (data) => {
        buffer += data.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop(); // Keep incomplete line in the buffer

        for (const line of lines) {
            if (!line.trim()) continue;

            try {
                const response = JSON.parse(line);

                if (response.status === 'ready') {
                    pythonReady = true;
                    logger.info('Python background removal server ready');
                } else if (requestQueue.length > 0) {
                    const { resolve, reject } = requestQueue.shift();
                    if (response.status === 'success') {
                        resolve(response);
                    } else {
                        reject(new Error(response.message || 'Python processing failed'));
                    }
                }
            } catch (err) {
                logger.error('Failed to parse Python response:', err.message);
            }
        }
    });

    pythonProcess.stderr.on('data', (data) => {
        logger.warn('Python stderr:', data.toString().trim());
    });

    pythonProcess.on('close', (code) => {
        logger.warn(`Python server exited with code ${code}`);
        pythonProcess = null;
        pythonReady = false;
        // Reject pending requests
        requestQueue.forEach(({ reject }) => reject(new Error('Python server died')));
        requestQueue = [];
    });

    pythonProcess.on('error', (err) => {
        logger.error('Python server error:', err.message);
    });
}

async function sendToPython(command) {
    if (!pythonProcess || !pythonReady) {
        startPythonServer();
        // Wait for ready
        await new Promise((resolve) => {
            const checkReady = setInterval(() => {
                if (pythonReady) {
                    clearInterval(checkReady);
                    resolve();
                }
            }, 100);
        });
    }

    return new Promise((resolve, reject) => {
        requestQueue.push({ resolve, reject });
        pythonProcess.stdin.write(JSON.stringify(command) + '\n');
    });
}

export async function removeBackgroundPython(imageBuffer, threshold = 245, featherRadius = 2) {
    try {
        // Convert buffer to base64
        const imageB64 = imageBuffer.toString('base64');

        // Send it to a persistent Python server
        const response = await sendToPython({
            action: 'remove_background',
            image: imageB64,
            threshold,
            feather: featherRadius
        });

        // Convert base64 responses back to buffers
        const result = { image: Buffer.from(response.image, 'base64') };
        if (response.mask) result.mask = Buffer.from(response.mask, 'base64');
        if (response.feathered) result.feathered = Buffer.from(response.feathered, 'base64');
        return result;

    } catch (error) {
        logger.error('Python background removal failed:', error.message);
        throw error;
    }
}

// Start Python server when module loads
startPythonServer();
