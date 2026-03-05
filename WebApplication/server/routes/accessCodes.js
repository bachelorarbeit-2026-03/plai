import express from 'express';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { sendSuccess, errors } from '../utils/errorResponse.js';
import { createLogger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '../database/access_codes.db');

const router = express.Router();

let db = null;
function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
  }
  return db;
}

router.post('/validate', async (req, res) => {
  const { code } = req.body;
  if (!code) {
    return res.status(400).json({ success: false, error: 'Code is required' });
  }

  const db = getDb();
  const upperCode = code.trim().toUpperCase();

  const row = db.prepare('SELECT remaining_uses FROM access_codes WHERE UPPER(code) = ?').get(upperCode);

  if (!row || row.remaining_uses <= 0) {
    return res.status(403).json({
      success: false,
      error: !row ? 'Invalid code' : 'No uses remaining in this code'
    });
  }

  db.prepare('UPDATE access_codes SET remaining_uses = remaining_uses - 1 WHERE UPPER(code) = ?').run(upperCode);

  sendSuccess(res, { valid: true, remaining: row.remaining_uses - 1 });
});

export default router;
