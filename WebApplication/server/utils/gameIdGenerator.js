import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { createLogger } from './logger.js';

const logger = createLogger(import.meta.url);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, '../uploads');
const COUNTER_FILE = path.join(UPLOADS_DIR, '.game_counter');

let counter = null;

async function loadCounter() {
  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const data = await fs.readFile(COUNTER_FILE, 'utf-8');
    return parseInt(data, 10) || 1;
  } catch {
    return 1;
  }
}

async function saveCounter(value) {
  await fs.writeFile(COUNTER_FILE, value.toString(), 'utf-8');
}

async function getNextCounter() {
  if (counter === null) {
    counter = await loadCounter();
  }

  const current = counter;
  counter++;

  saveCounter(counter).catch(err => {
    logger.error('Failed to save counter:', err);
  });

  return current;
}

// Format: 2025_11_19_000001
export async function generateGameId() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  const uniqueId = await getNextCounter();
  const paddedId = String(uniqueId).padStart(6, '0');

  return `${year}_${month}_${day}_${paddedId}`;
}
