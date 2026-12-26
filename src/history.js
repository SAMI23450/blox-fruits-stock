'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_ENTRIES = 48; // ~2 days of mirage (2h) + normal (4h)
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

function ensureDir() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {}
}

function loadHistory() {
  ensureDir();
  try {
    const raw = fs.readFileSync(HISTORY_FILE, 'utf8');
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveHistory(entries) {
  ensureDir();
  try {
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(entries.slice(0, MAX_ENTRIES), null, 0));
  } catch (err) {
    console.error('[history] save failed:', err.message);
  }
}

function signature(items) {
  return (items || [])
    .map(i => (i.key || i.name || '').toLowerCase())
    .filter(Boolean)
    .sort()
    .join('|');
}

/**
 * Record a stock snapshot if it changed.
 * Returns { changed: boolean, entry?: object }
 */
function record(stock) {
  if (!stock) return { changed: false };
  const history = loadHistory();
  const now = stock.updatedAt || Date.now();

  const normalSig = signature(stock.normal?.items);
  const mirageSig = signature(stock.mirage?.items);

  const last = history[0];
  if (last && last.normalSig === normalSig && last.mirageSig === mirageSig) {
    return { changed: false, history };
  }

  const entry = {
    at: now,
    normal: {
      items: (stock.normal?.items || []).map(i => ({
        name: i.name,
        key: i.key,
        rarity: i.rarity,
        price: i.price
      })),
      nextChangeAt: stock.normal?.nextChangeAt || null
    },
    mirage: {
      items: (stock.mirage?.items || []).map(i => ({
        name: i.name,
        key: i.key,
        rarity: i.rarity,
        price: i.price
      })),
      nextChangeAt: stock.mirage?.nextChangeAt || null
    },
    normalSig,
    mirageSig
  };

  history.unshift(entry);
  if (history.length > MAX_ENTRIES) history.length = MAX_ENTRIES;
  saveHistory(history);
  return { changed: true, entry, history };
}

function getHistory(limit = 24) {
  return loadHistory().slice(0, Math.min(limit, MAX_ENTRIES));
}

module.exports = { record, getHistory, loadHistory, MAX_ENTRIES };
