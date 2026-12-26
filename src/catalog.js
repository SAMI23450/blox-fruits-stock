'use strict';

// Fruit catalogue + dealer Beli prices (Update 30 / Dec 2026 snapshot)
// Live source prices always win; these are fallbacks only.

const FRUITS = [
  ['rocket', 'Rocket', 'common', '🚀'],
  ['spin', 'Spin', 'common', '🌀'],
  ['blade', 'Blade', 'common', '🗡️'],
  ['spring', 'Spring', 'common', '🌷'],
  ['bomb', 'Bomb', 'common', '💣'],
  ['smoke', 'Smoke', 'common', '💨'],
  ['spike', 'Spike', 'common', '📌'],
  ['flame', 'Flame', 'uncommon', '🔥'],
  ['ice', 'Ice', 'uncommon', '🧊'],
  ['sand', 'Sand', 'uncommon', '🏜️'],
  ['dark', 'Dark', 'uncommon', '🌑'],
  ['eagle', 'Eagle', 'uncommon', '🦅'],
  ['diamond', 'Diamond', 'uncommon', '💎'],
  ['light', 'Light', 'rare', '✨'],
  ['rubber', 'Rubber', 'rare', '🩷'],
  ['ghost', 'Ghost', 'rare', '👻'],
  ['magma', 'Magma', 'rare', '🌋'],
  ['quake', 'Quake', 'legendary', '🌊'],
  ['buddha', 'Buddha', 'legendary', '🧘'],
  ['love', 'Love', 'legendary', '💗'],
  ['creation', 'Creation', 'legendary', '🧬'],
  ['spider', 'Spider', 'legendary', '🕷️'],
  ['sound', 'Sound', 'legendary', '🎵'],
  ['phoenix', 'Phoenix', 'legendary', '🪽'],
  ['portal', 'Portal', 'legendary', '🌀'],
  ['lightning', 'Lightning', 'legendary', '⚡'],
  ['pain', 'Pain', 'legendary', '😖'],
  ['blizzard', 'Blizzard', 'legendary', '🌨️'],
  ['gravity', 'Gravity', 'mythical', '🪐'],
  ['mammoth', 'Mammoth', 'mythical', '🦣'],
  ['t_rex', 'T-Rex', 'mythical', '🦖'],
  ['dough', 'Dough', 'mythical', '🍩'],
  ['shadow', 'Shadow', 'mythical', '🌘'],
  ['venom', 'Venom', 'mythical', '🐍'],
  ['gas', 'Gas', 'mythical', '☣️'],
  ['spirit', 'Spirit', 'mythical', '👻'],
  ['tiger', 'Tiger', 'mythical', '🐅'],
  ['yeti', 'Yeti', 'mythical', '❄️'],
  ['kitsune', 'Kitsune', 'mythical', '🦊'],
  ['control', 'Control', 'mythical', '🎮'],
  ['dragon', 'Dragon', 'mythical', '🐉'],
  ['magnet', 'Magnet', 'mythical', '🧲']
].map(([key, name, rarity, unicode]) => Object.freeze({ key, name, rarity, unicode }));

const PRICE_FALLBACKS = Object.freeze({
  rocket: 5000, spin: 7500, blade: 30000, spring: 60000, bomb: 80000, smoke: 100000, spike: 180000,
  flame: 250000, ice: 350000, sand: 420000, dark: 500000, eagle: 550000, diamond: 600000,
  light: 650000, rubber: 750000, ghost: 940000, magma: 960000, quake: 1000000, buddha: 1200000,
  love: 1300000, creation: 1400000, spider: 1500000, sound: 1700000, phoenix: 1800000,
  portal: 1900000, lightning: 2100000, pain: 2300000, blizzard: 2400000, gravity: 2500000,
  mammoth: 2700000, t_rex: 2700000, dough: 2800000, shadow: 2900000, venom: 3000000,
  gas: 3200000, spirit: 3400000, tiger: 5000000, yeti: 5000000, magnet: 6000000,
  kitsune: 8000000, control: 9000000, dragon: 15000000
});

const RARITY_COLORS = Object.freeze({
  common: '#9ca3af',
  uncommon: '#3b82f6',
  rare: '#a855f7',
  legendary: '#ec4899',
  mythical: '#ef4444'
});

const BY_KEY = new Map(FRUITS.map(f => [f.key, f]));
const ALIASES = Object.freeze({
  falcon: 'eagle', leopard: 'tiger', rumble: 'lightning', barrier: 'creation',
  paw: 'pain', chop: 'blade', trex: 't_rex', 't-rex': 't_rex', 't rex': 't_rex'
});

function normalizeName(value) {
  const raw = String(value || '').trim().toLowerCase().replace(/ fruit$/, '');
  const key = ALIASES[raw] || raw.replace(/[\s-]+/g, '_');
  return BY_KEY.get(key) || null;
}

module.exports = { FRUITS, BY_KEY, ALIASES, RARITY_COLORS, PRICE_FALLBACKS, normalizeName };
