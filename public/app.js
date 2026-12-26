'use strict';

const $ = (s) => document.querySelector(s);

/* ---------- language ---------- */

const DICTS = window.I18N;
const LANG_ORDER = window.I18N_ORDER;
const STORE_KEY = 'fruitstock.lang';
let lang = 'en';

function pickLang(saved) {
  if (saved && DICTS[saved]) return saved;
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  if (DICTS[nav]) return nav;
  const base = nav.split('-')[0];
  if (DICTS[base]) return base;
  if (base === 'zh') return nav.toLowerCase().includes('tw') || nav.toLowerCase().includes('hk') ? 'zh-TW' : 'zh';
  return 'en';
}

try { lang = pickLang(localStorage.getItem(STORE_KEY)); } catch { lang = pickLang(null); }

function t(key) {
  const cur = DICTS[lang] && DICTS[lang].t;
  if (cur && cur[key] != null) return cur[key];
  const en = DICTS.en.t;
  return en[key] != null ? en[key] : key;
}

function rarityText(rarity) {
  const key = 'rarity.' + rarity;
  const out = t(key);
  return out === key ? rarity : out;
}

function buildLangSelect() {
  const sel = $('#lang-select');
  sel.textContent = '';
  for (const code of LANG_ORDER) {
    const d = DICTS[code];
    if (!d) continue;
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = d.flag + '  ' + d.name;
    sel.appendChild(opt);
  }
  sel.value = lang;
  sel.addEventListener('change', () => {
    if (!DICTS[sel.value]) return;
    lang = sel.value;
    try { localStorage.setItem(STORE_KEY, lang); } catch {}
    applyLang();
  });
}

/* ---------- state ---------- */

let data = null;
let historyEntries = null;     // null = not loaded yet
let historyFailed = false;
let statusKey = 'loading';
let statusOk = null;           // null = neutral
let lastUpdateMs = null;
let apiText = null;            // null = placeholder

const apiUrl = location.origin + '/api/stock';

/* ---------- helpers ---------- */

function pad(n) { return String(n).padStart(2, '0'); }

function formatBeli(n) {
  if (n == null || !Number.isFinite(n)) return '—';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1) + 'K';
  return String(n);
}

function countdown(ms) {
  let diff = Math.max(0, ms - Date.now());
  const h = Math.floor(diff / 3_600_000); diff %= 3_600_000;
  const m = Math.floor(diff / 60_000); diff %= 60_000;
  const s = Math.floor(diff / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function isoUtc(ms) {
  if (!ms) return '';
  return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
}

function cell(text, cls) {
  const td = document.createElement('td');
  td.textContent = text;
  if (cls) td.className = cls;
  return td;
}

const order = { mythical: 0, legendary: 1, rare: 2, uncommon: 3, common: 4 };

/* ---------- render ---------- */

function renderStatus() {
  const dot = $('#status-dot');
  dot.className = 'dot' + (statusOk === true ? ' ok' : statusOk === false ? ' err' : '');
  $('#status-text').textContent = t(statusKey);
  $('#updated').textContent = lastUpdateMs ? '· ' + t('lastUpdate') + ': ' + isoUtc(lastUpdateMs) : '';
}

function renderList(el, items) {
  el.textContent = '';
  if (!data) {
    const tr = document.createElement('tr');
    tr.appendChild(cell(t('loading'), 'empty')).colSpan = 3;
    el.appendChild(tr);
    return;
  }
  if (!items || !items.length) {
    const tr = document.createElement('tr');
    tr.appendChild(cell(t('noFruits'), 'empty')).colSpan = 3;
    el.appendChild(tr);
    return;
  }
  const sorted = [...items].sort((a, b) => {
    const ra = order[a.rarity] ?? 9;
    const rb = order[b.rarity] ?? 9;
    if (ra !== rb) return ra - rb;
    return (b.price || 0) - (a.price || 0);
  });
  for (const item of sorted) {
    const rarity = item.rarity || 'common';
    const tr = document.createElement('tr');
    tr.appendChild(cell((item.unicode ? item.unicode + ' ' : '') + item.name, 'fruit-name'));
    tr.appendChild(cell(rarityText(rarity), 'r-' + rarity));
    tr.appendChild(cell(formatBeli(item.price) + ' Beli', 'right price'));
    el.appendChild(tr);
  }
}

function chip(item) {
  const r = item.rarity || 'common';
  const span = document.createElement('span');
  span.className = 'r-' + r;
  span.title = rarityText(r);
  span.textContent = item.name;
  return span;
}

function renderHistory() {
  const el = $('#history-list');
  el.textContent = '';

  const msg = (text) => {
    const tr = document.createElement('tr');
    tr.appendChild(cell(text, 'empty')).colSpan = 3;
    el.appendChild(tr);
  };

  if (historyFailed) return msg(t('histFail'));
  if (historyEntries === null) return msg(t('loading'));
  if (!historyEntries.length) return msg(t('noHistory'));

  for (const e of historyEntries) {
    const tr = document.createElement('tr');
    tr.appendChild(cell(isoUtc(e.at)));
    for (const side of [e.normal, e.mirage]) {
      const td = document.createElement('td');
      const items = (side && side.items) || [];
      if (!items.length) {
        td.textContent = '—';
      } else {
        items.forEach((item, i) => {
          if (i) td.appendChild(document.createTextNode(', '));
          td.appendChild(chip(item));
        });
      }
      tr.appendChild(td);
    }
    el.appendChild(tr);
  }
}

function renderApi() {
  $('#get-api').textContent = t('getApi');
  const out = $('#api-output');
  out.textContent = apiText === null ? t('apiPlaceholder') : apiText;
}

function tick() {
  if (!data) return;
  if (data.normal && data.normal.nextChangeAt) {
    $('#normal-timer').textContent = countdown(data.normal.nextChangeAt);
    $('#normal-utc').textContent = '(' + isoUtc(data.normal.nextChangeAt) + ')';
  }
  if (data.mirage && data.mirage.nextChangeAt) {
    $('#mirage-timer').textContent = countdown(data.mirage.nextChangeAt);
    $('#mirage-utc').textContent = '(' + isoUtc(data.mirage.nextChangeAt) + ')';
  }
}

/* ---------- code snippets ---------- */

const SNIPPETS = window.SNIPPETS || [];
let activeSnippet = 0;

function renderSnippets() {
  const box = $('#snippet-btns');
  const out = $('#code-output');
  if (!box || !out || !SNIPPETS.length) return;

  if (!box.childElementCount) {
    SNIPPETS.forEach((sn, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lang-btn';
      btn.dataset.i = String(i);
      btn.textContent = sn.icon + ' ' + sn.name;
      btn.addEventListener('click', () => {
        activeSnippet = i;
        renderSnippets();
      });
      box.appendChild(btn);
    });
  }

  for (const btn of box.children) {
    btn.classList.toggle('active', Number(btn.dataset.i) === activeSnippet);
  }
  const sn = SNIPPETS[activeSnippet];
  out.textContent = sn ? sn.code(apiUrl) : '';
}

function applyLang() {
  const d = DICTS[lang] || DICTS.en;
  document.documentElement.lang = lang;
  document.documentElement.dir = d.dir || 'ltr';
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.getAttribute('data-i18n'));
  }
  if ($('#lang-select').value !== lang) $('#lang-select').value = lang;
  renderStatus();
  renderList($('#normal-fruits'), data && data.normal && data.normal.items);
  renderList($('#mirage-fruits'), data && data.mirage && data.mirage.items);
  renderHistory();
  renderApi();
  renderSnippets();
}

/* ---------- data ---------- */

async function loadStock() {
  try {
    const res = await fetch('/api/stock', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    data = json;
    lastUpdateMs = json.updatedAt || null;
    statusKey = json.error ? 'source' : 'online';
    statusOk = !json.error;
    renderStatus();
    renderList($('#normal-fruits'), json.normal && json.normal.items);
    renderList($('#mirage-fruits'), json.mirage && json.mirage.items);
    tick();
  } catch (err) {
    console.error(err);
    statusKey = 'fail';
    statusOk = false;
    renderStatus();
    if (!data) {
      renderList($('#normal-fruits'), null);
      renderList($('#mirage-fruits'), null);
    }
  }
}

async function loadHistory() {
  try {
    const res = await fetch('/api/history?limit=16', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    historyEntries = json.entries || [];
    historyFailed = false;
  } catch (err) {
    console.error(err);
    historyFailed = true;
  }
  renderHistory();
}

/* ---------- GET API button ---------- */

$('#api-url').textContent = apiUrl;

$('#get-api').addEventListener('click', async () => {
  const btn = $('#get-api');
  btn.disabled = true;
  apiText = t('apiLoading');
  renderApi();
  try {
    const res = await fetch('/api/stock', { cache: 'no-store' });
    const text = await res.text();
    let body = text;
    try { body = JSON.stringify(JSON.parse(text), null, 2); } catch {}
    apiText =
      'HTTP ' + res.status + (res.statusText ? ' ' + res.statusText : '') + '\n' +
      'GET ' + apiUrl + '\n' +
      'time: ' + new Date().toISOString() + '\n\n' +
      body;
  } catch (err) {
    apiText = t('apiFailed') + err.message;
  } finally {
    btn.disabled = false;
    renderApi();
  }
});

/* ---------- start ---------- */

buildLangSelect();
applyLang();
loadStock();
loadHistory();
setInterval(loadStock, 30_000);
setInterval(loadHistory, 60_000);
setInterval(tick, 1000);
