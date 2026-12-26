'use strict';

const http = require('node:http');
const https = require('node:https');
const fs = require('node:fs');
const path = require('node:path');
const { fetchStock } = require('./provider');
const { record, getHistory } = require('./history');
const { notifyGoodFruits } = require('./discord');

const PORT = Number(process.env.PORT) || 3000;
const POLL_MS = Math.max(30000, Number(process.env.POLL_INTERVAL_MS) || 90000);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

let cache = {
  normal: { items: [], nextChangeAt: null },
  mirage: { items: [], nextChangeAt: null },
  updatedAt: null,
  source: null,
  error: null
};
let lastFetchOk = false;
let fetching = false;
let previousEntry = null;

async function refresh() {
  if (fetching) return;
  fetching = true;
  try {
    const stock = await fetchStock();
    cache = stock;
    lastFetchOk = !stock.error;

    if (!stock.error && (stock.normal.items.length || stock.mirage.items.length)) {
      const result = record(stock);
      if (result.changed) {
        await notifyGoodFruits(stock, previousEntry);
        previousEntry = result.entry;
      }
    }

    console.log(
      `[stock] refreshed @ ${new Date().toISOString()} | normal=${stock.normal.items.length} mirage=${stock.mirage.items.length}` +
        (stock.source ? ` | source=${stock.source}` : '') +
        (stock.error ? ` | ${stock.error}` : '')
    );
  } catch (err) {
    console.error('[stock] refresh failed:', err.message);
  } finally {
    fetching = false;
  }
}

refresh();
setInterval(refresh, POLL_MS);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=15',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
      'Content-Length': data.length
    });
    res.end(data);
  });
}

function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (pathname === '/api/stock') {
    return sendJson(res, 200, {
      normal: cache.normal,
      mirage: cache.mirage,
      updatedAt: cache.updatedAt,
      source: cache.source || undefined,
      error: cache.error || undefined
    });
  }
  if (pathname === '/api/stock/normal') return sendJson(res, 200, cache.normal);
  if (pathname === '/api/stock/mirage') return sendJson(res, 200, cache.mirage);
  if (pathname === '/api/history') {
    const limit = Math.min(48, Math.max(1, Number(url.searchParams.get('limit')) || 24));
    return sendJson(res, 200, { entries: getHistory(limit), max: 48 });
  }
  if (pathname === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      lastFetchOk,
      updatedAt: cache.updatedAt,
      nextPollMs: POLL_MS
    });
  }

  let filePath = path.join(PUBLIC_DIR, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) filePath = path.join(PUBLIC_DIR, 'index.html');
    sendFile(res, filePath);
  });
}

const keyPath = process.env.HTTPS_KEY;
const certPath = process.env.HTTPS_CERT;

if (keyPath && certPath && fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  https.createServer({
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
  }, handler).listen(PORT, () => {
    console.log(`HTTPS server listening on https://0.0.0.0:${PORT}`);
  });
} else {
  http.createServer(handler).listen(PORT, () => {
    console.log(`HTTP server listening on http://0.0.0.0:${PORT}`);
    if (keyPath || certPath) console.log('HTTPS_KEY / HTTPS_CERT set but files missing – running HTTP only.');
    console.log('Tip: put this behind Caddy / nginx / Cloudflare, or deploy to Vercel / Docker.');
  });
}
