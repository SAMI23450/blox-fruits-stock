'use strict';

const { normalizeName } = require('./catalog');

// Default "good" fruits = mythical + legendary. Override with GOOD_FRUITS=kitsune,dragon,dough
function goodKeys() {
  const env = String(process.env.GOOD_FRUITS || '').trim();
  if (env) {
    return new Set(
      env.split(/[\s,]+/).map(s => s.trim().toLowerCase().replace(/[\s-]+/g, '_')).filter(Boolean)
    );
  }
  // mythical + legendary from catalog
  const { FRUITS } = require('./catalog');
  return new Set(FRUITS.filter(f => f.rarity === 'mythical' || f.rarity === 'legendary').map(f => f.key));
}

function findGood(items, good) {
  return (items || []).filter(item => {
    const fruit = normalizeName(item.name) || (item.key ? { key: item.key, name: item.name, rarity: item.rarity } : null);
    return fruit && good.has(fruit.key);
  });
}

function rarityColor(rarity) {
  const map = {
    mythical: 0xe74c3c,
    legendary: 0xe843c5,
    rare: 0x9b59b6,
    uncommon: 0x3498db,
    common: 0x95a5a6
  };
  return map[rarity] || 0x5865f2;
}

function formatPrice(n) {
  if (n == null) return '—';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

/**
 * Send Discord webhook when good fruits appear in a stock change.
 * Env: DISCORD_WEBHOOK_URL
 */
async function notifyGoodFruits(stock, previousEntry) {
  const webhook = String(process.env.DISCORD_WEBHOOK_URL || '').trim();
  if (!webhook) return;

  const good = goodKeys();
  const types = [];

  for (const type of ['normal', 'mirage']) {
    const items = stock[type]?.items || [];
    const hits = findGood(items, good);
    if (!hits.length) continue;

    // Skip if same good fruits were already in previous snapshot of this type
    if (previousEntry) {
      const prevHits = findGood(previousEntry[type]?.items || [], good);
      const prevKeys = new Set(prevHits.map(h => (h.key || h.name || '').toLowerCase()));
      const newHits = hits.filter(h => !prevKeys.has((h.key || h.name || '').toLowerCase()));
      if (!newHits.length) continue;
      types.push({ type, hits: newHits });
    } else {
      types.push({ type, hits });
    }
  }

  if (!types.length) return;

  const embeds = types.map(({ type, hits }) => {
    const label = type === 'mirage' ? 'Mirage Stock' : 'Normal Stock';
    const lines = hits.map(h => {
      const fruit = normalizeName(h.name) || h;
      const emoji = fruit.unicode || '🍎';
      return `${emoji} **${fruit.name || h.name}** — ${formatPrice(h.price)} Beli`;
    });
    const topRarity = hits.some(h => (h.rarity || '') === 'mythical')
      ? 'mythical'
      : hits.some(h => (h.rarity || '') === 'legendary')
        ? 'legendary'
        : hits[0]?.rarity || 'rare';

    return {
      title: `🔥 Good fruit in ${label}`,
      description: lines.join('\n'),
      color: rarityColor(topRarity),
      footer: { text: 'Blox Fruits Stock' },
      timestamp: new Date().toISOString()
    };
  });

  const body = {
    username: 'Blox Fruits Stock',
    embeds
  };

  try {
    const res = await fetch(webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      console.error('[discord] webhook failed:', res.status, await res.text().catch(() => ''));
    } else {
      console.log('[discord] notified good fruits:', types.map(t => `${t.type}=${t.hits.map(h => h.name).join(',')}`).join(' '));
    }
  } catch (err) {
    console.error('[discord] webhook error:', err.message);
  }
}

module.exports = { notifyGoodFruits, goodKeys, findGood };
