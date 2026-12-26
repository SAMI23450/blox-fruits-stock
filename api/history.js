// Vercel: history is limited (no persistent disk by default).
// Returns empty or in-memory if available. Prefer Docker/VPS for full history.

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=15');
  res.status(200).json({
    entries: [],
    max: 0,
    note: 'Persistent history requires Docker or a VPS. On Vercel this endpoint is a stub.'
  });
};
