import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check if HTTPS certificates exist
const certPath = path.resolve(__dirname, 'cert', 'cert.pem');
const keyPath = path.resolve(__dirname, 'cert', 'key.pem');
const hasHttps = fs.existsSync(certPath) && fs.existsSync(keyPath);

export default defineConfig({
    plugins: [
        react()
    ],

    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    },

    // Tell esbuild to treat .js files as JSX
    esbuild: {
        loader: 'jsx',
        include: /src\/.*\.jsx?$/,
        exclude: []
    },

    optimizeDeps: {
        esbuildOptions: {
            loader: {
                '.js': 'jsx',
            },
        },
    },

    server: {
        host: '0.0.0.0',
        port: 3001,
        https: hasHttps ? {
            key: fs.readFileSync(keyPath),
            cert: fs.readFileSync(certPath),
        } : false,
        proxy: {
            '/api': {
                target: hasHttps ? 'https://localhost:3002' : 'http://localhost:3002',
                changeOrigin: true,
                secure: false,
            },
            '/uploads': {
                target: hasHttps ? 'https://localhost:3002' : 'http://localhost:3002',
                changeOrigin: true,
                secure: false,
            },
            '/assets': {
                target: hasHttps ? 'https://localhost:3002' : 'http://localhost:3002',
                changeOrigin: true,
                secure: false,
            }
        }
    },

    build: {
        outDir: 'dist',
    },
});

// Log HTTPS status
console.log(hasHttps
    ? 'HTTPS enabled - Server will run on https://localhost:3001'
    : 'HTTP mode - Run "npm run generate-cert" to enable HTTPS'
);