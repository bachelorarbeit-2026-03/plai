import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import https from 'https';
import { fileURLToPath } from 'url';
import gamesRouter from './server/routes/games.js';
import aiRouter from './server/routes/ai.js';
import accessCodesRouter from './server/routes/accessCodes.js';
import backgroundRemovalRouter from './server/routes/backgroundRemoval.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Check for HTTPS certificates
const certPath = path.join(__dirname, 'cert', 'cert.pem');
const keyPath = path.join(__dirname, 'cert', 'key.pem');
const hasHttps = fs.existsSync(certPath) && fs.existsSync(keyPath);

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Game files
app.use('/uploads', express.static(path.join(__dirname, 'server/uploads')));

// Music assets
app.use('/assets/music', express.static(path.join(__dirname, 'server/assets/music')));

// Serve static frontend in production
app.use(express.static(path.join(__dirname, 'dist')));

// API Routes
app.use('/api/games', gamesRouter);
app.use('/api/ai', aiRouter);
app.use('/api/access-codes', accessCodesRouter);
app.use('/api/background-removal', backgroundRemovalRouter);

// Catch-all: serve index.html for SPA routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

if (hasHttps) {
  const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
  };
  https.createServer(httpsOptions, app).listen(PORT, () => {
    console.log(`[Server] HTTPS server running on https://localhost:${PORT}`);
    console.log(`[Server] Uploads directory: ${path.join(__dirname, 'server/uploads')}`);
  });
} else {
  app.listen(PORT, () => {
    console.log(`[Server] HTTP server running on http://localhost:${PORT}`);
    console.log(`[Server] Uploads directory: ${path.join(__dirname, 'server/uploads')}`);
    console.log(`[Server] Warning: Running without HTTPS. Run 'npm run generate-cert' to enable HTTPS.`);
  });
}
