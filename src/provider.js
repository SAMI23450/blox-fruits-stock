'use strict';

const { normalizeName, PRICE_FALLBACKS } = require('./catalog');

const INTERVALS = Object.freeze({
  normal: 4 * 60 * 60 * 1000, // 4 hours
  mirage: 2 * 60 * 60 * 1000  // 2 hours
});

const DEFAULT_SOURCES = [
  'https://bloxfruit.io/blox-fruits-stock-today/',
  'https://blox-fruits-wiki.com/wiki/stock/'
];

function nextAlignedReset(type, now = Date.now()) {
  const interval = INTERVALS[type];
  return (Math.floor(now / interval) + 1) * interval;
}

function toTimestamp(value, now = Date.now()) {
  if (value == null || value === '') return null;
  const numeric = typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(String(value)) ? Number(value) : NaN;
  if (Number.isFinite(numeric)) {
    if (numeric < 1e6) return now + numeric * 1000; // seconds remaining
    return numeric < 1e12 ? numeric * 1000 : numeric; // epoch seconds / ms
  }
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : null;
}

function stripTags(value) {
  return String(value || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ').trim();
}

function parseJsonStock(input, now = Date.now()) {
  let data = input;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return null; }
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch { return null; }
    }
  }
  if (!data || typeof data !== 'object') return null;

  const pick = (...values) => values.find(v => v !== undefined && v !== null);

  const parse = (type) => {
    const isNormal = type === 'normal';
    let raw = pick(
      data[type], data[`${type}Stock`], data.stocks?.[type], data.data?.[type],
      data.data?.[`${type}Stock`], data[isNormal ? 'normal_stock' : 'mirage_stock'],
      data.data?.[isNormal ? 'normal_stock' : 'mirage_stock'],
      data[isNormal ? 'normal_now' : 'mirage_now']
    );
    if (Array.isArray(raw)) raw = { items: raw };
    raw ||= {};

    const items = pick(raw.items, raw.fruits, raw.stock, raw.current, raw.now, raw.in_stock, []);
    const list = (Array.isArray(items) ? items : [])
      .map(item => (typeof item === 'string' ? { name: item } : item))
      .filter(item => item && (item.name || item.fruit))
      .map(item => {
        const rawPrice = item.price ?? item.beli ?? item.beli_price ?? item.money_price ?? item.beliPrice ?? item.cost;
        const parsedPrice = rawPrice == null ? null : Number(String(rawPrice).replace(/[^0-9.]/g, ''));
        return {
          name: String(item.name || item.fruit || item.title),
          price: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : null
        };
      });

    const timestamp = pick(
      raw.nextChangeAt, raw.next_change_at, raw.nextChange, raw.next_change,
      raw.nextResetAt, raw.resets_at, raw.reset_in, raw.seconds_until_reset,
      data[isNormal ? 'next_normal' : 'next_mirage'],
      data[isNormal ? 'normal_resets_at' : 'mirage_resets_at']
    );
    let nextChangeAt = toTimestamp(timestamp, now);
    if (timestamp != null && typeof timestamp === 'number' && timestamp < 1e6) {
      nextChangeAt = now + timestamp * 1000;
    }
    return { items: list, nextChangeAt };
  };

  const normal = parse('normal');
  const mirage = parse('mirage');
  if (!normal.items.length && !mirage.items.length) return null;
  return { normal, mirage };
}

function parseBloxFruitIoHtml(html, now = Date.now()) {
  const parseSection = (heading, intervalType) => {
    const re = new RegExp(
      `<h2\\b[^>]*>\\s*${heading.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\s*</h2>([\\s\\S]*?)(?=<h2\\b|$)`,
      'i'
    );
    const match = re.exec(html);
    if (!match) return { items: [], nextChangeAt: null };
    const section = match[1];

    const resetMatch = stripTags(section).match(
      /(?:Next reset[^\n]{0,50}\n?\s*|Next reset\s*[·:-]\s*)([A-Za-z]{3}\s+\d{1,2},\s+\d{1,2}:\d{2}\s+[AP]M\s+UTC)/i
    );
    let nextChangeAt = null;
    if (resetMatch) {
      const dateText = resetMatch[1];
      const year = new Date(now).getUTCFullYear();
      nextChangeAt = Date.parse(`${dateText.replace(/\s+UTC$/i, '')} ${year} UTC`);
      if (Number.isFinite(nextChangeAt) && nextChangeAt <= now) {
        nextChangeAt = Date.parse(`${dateText.replace(/\s+UTC$/i, '')} ${year + 1} UTC`);
      }
    }

    const items = [];
    const cards = [...section.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)];
    for (let i = 0; i < cards.length; i++) {
      const name = stripTags(cards[i][1]);
      const fruit = normalizeName(name);
      if (!fruit) continue;
      const start = cards[i].index + cards[i][0].length;
      const end = cards[i + 1]?.index ?? section.length;
      const cardText = stripTags(section.slice(start, end));
      const priceMatch = cardText.match(/\bBeli\s+([\d,]+)/i);
      items.push({
        name: fruit.name,
        price: priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null
      });
    }
    if (!nextChangeAt) nextChangeAt = nextAlignedReset(intervalType, now);
    return { items, nextChangeAt };
  };

  const normal = parseSection('Current Normal Stock', 'normal');
  const mirage = parseSection('Current Mirage Stock', 'mirage');
  if (!normal.items.length && !mirage.items.length) return null;
  return { normal, mirage };
}

function parseWikiHtml(html, now = Date.now()) {
  function sectionHtml(html, heading, endHeading) {
    const headingRe = new RegExp(
      `<h[1-6]\\b[^>]*>[\\s\\S]*?${heading.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}[\\s\\S]*?</h[1-6]>`,
      'i'
    );
    const startMatch = headingRe.exec(html);
    if (!startMatch) return '';
    const start = startMatch.index + startMatch[0].length;
    const rest = html.slice(start);
    const endRe = new RegExp(
      `<h[1-6]\\b[^>]*>[\\s\\S]*?${endHeading.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}[\\s\\S]*?</h[1-6]>`,
      'i'
    );
    const endMatch = endRe.exec(rest);
    return rest.slice(0, endMatch ? endMatch.index : rest.length);
  }

  function parseWikiSection(section, fallbackNextChangeAt = null) {
    const items = [];
    const anchors = [...section.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)];
    for (let i = 0; i < anchors.length; i++) {
      const name = stripTags(anchors[i][1]);
      const fruit = normalizeName(name);
      if (!fruit) continue;
      const start = anchors[i].index + anchors[i][0].length;
      const end = anchors[i + 1]?.index ?? section.length;
      const nearby = section.slice(start, end);
      const priceMatch = nearby.match(/(?:alt\s*=\s*["']Money["']|\bMoney\b|\bBeli\b)[\s\S]{0,180}?([\d,]+)/i);
      items.push({
        name: fruit.name,
        price: priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null
      });
    }
    const resetText = stripTags(section).match(
      /(?:Resets?\s+in|Next\s+reset)[\s\S]{0,100}?(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\s*UTC/i
    );
    const nextChangeAt = resetText
      ? Date.parse(`${resetText[1]} UTC`)
      : fallbackNextChangeAt;
    return {
      items,
      nextChangeAt: Number.isFinite(nextChangeAt) ? nextChangeAt : null
    };
  }

  const normalSection = sectionHtml(html, 'Current Stock', 'Last Stock');
  const mirageSection = sectionHtml(html, 'Current Mirage Stock', 'Last Mirage Stock');
  if (!normalSection && !mirageSection) return null;

  const normal = parseWikiSection(normalSection);
  const mirage = parseWikiSection(mirageSection);
  if (!normal.nextChangeAt) normal.nextChangeAt = nextAlignedReset('normal', now);
  if (!mirage.nextChangeAt) mirage.nextChangeAt = nextAlignedReset('mirage', now);
  if (!normal.items.length && !mirage.items.length) return null;
  return { normal, mirage };
}

const BROWSER_HEADERS = {
  'user-agent':
    process.env.STOCK_USER_AGENT ||
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7',
  'accept-language': 'en-US,en;q=0.9',
  'cache-control': 'no-cache',
  pragma: 'no-cache'
};

function enrichItems(items) {
  return (items || []).map(item => {
    const fruit = normalizeName(item.name);
    const price =
      item.price ??
      (fruit ? PRICE_FALLBACKS[fruit.key] : null) ??
      null;
    return {
      name: fruit?.name || item.name,
      key: fruit?.key || null,
      rarity: fruit?.rarity || null,
      unicode: fruit?.unicode || null,
      price: Number.isFinite(price) && price > 0 ? price : null
    };
  });
}

function finalize(stock, now = Date.now()) {
  if (!stock) return null;
  const normal = {
    items: enrichItems(stock.normal?.items),
    nextChangeAt: stock.normal?.nextChangeAt || nextAlignedReset('normal', now)
  };
  const mirage = {
    items: enrichItems(stock.mirage?.items),
    nextChangeAt: stock.mirage?.nextChangeAt || nextAlignedReset('mirage', now)
  };
  return {
    normal,
    mirage,
    updatedAt: now
  };
}

async function fetchFromUrl(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: BROWSER_HEADERS,
      redirect: 'follow'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.text();
    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (contentType.includes('json') || body.trim().startsWith('{') || body.trim().startsWith('[')) {
      const parsed = parseJsonStock(body);
      if (parsed) return finalize(parsed);
    }

    const html =
      parseBloxFruitIoHtml(body) ||
      parseWikiHtml(body);
    if (html) return finalize(html);

    throw new Error('Unsupported response format');
  } finally {
    clearTimeout(timer);
  }
}

async function fetchStock() {
  const custom = String(process.env.STOCK_API_URL || '').trim();
  const urls = custom ? [custom, ...DEFAULT_SOURCES] : DEFAULT_SOURCES;
  const failures = [];

  for (const url of urls) {
    try {
      const stock = await fetchFromUrl(url);
      if (stock && (stock.normal.items.length || stock.mirage.items.length)) {
        return { ...stock, source: url };
      }
    } catch (err) {
      failures.push(`${new URL(url).host}: ${err.message}`);
    }
  }

  // Absolute fallback: empty stock + correct aligned timers so the site still works
  const now = Date.now();
  return {
    normal: { items: [], nextChangeAt: nextAlignedReset('normal', now) },
    mirage: { items: [], nextChangeAt: nextAlignedReset('mirage', now) },
    updatedAt: now,
    source: null,
    error: failures.length ? `All sources failed: ${failures.join(' | ')}` : 'No sources available'
  };
}

module.exports = {
  fetchStock,
  nextAlignedReset,
  INTERVALS,
  parseJsonStock
};
