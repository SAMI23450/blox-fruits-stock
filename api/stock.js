// Vercel serverless function: GET /api/stock
// Fetches live stock on each request (short cache via headers).
// Note: Discord webhooks & persistent history need a long-running host (Docker / VPS).
// On Vercel, history is in-memory per instance only.

const { fetchStock } = require('../src/provider');

let cache = null;
let cacheAt = 0;
const TTL = 45_000; // 45s

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const now = Date.now();
    if (!cache || now - cacheAt > TTL) {
      cache = await fetchStock();
      cacheAt = now;
    }
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    res.status(200).json({
      normal: cache.normal,
      mirage: cache.mirage,
      updatedAt: cache.updatedAt,
      source: cache.source || undefined,
      error: cache.error || undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch stock' });
  }
};
