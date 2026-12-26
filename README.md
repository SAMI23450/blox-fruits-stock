<div align="center">
  <img src="assets/logo.svg" width="132" height="132" alt="Blox Fruits Stock logo" />

  # Blox Fruits Stock

  **Live Normal and Mirage stock for Blox Fruits.** Beli prices, reset timers, a clean JSON API, a page in 20 languages, and copy-paste code snippets for 17 languages.

  [![Stars](https://img.shields.io/github/stars/SAMI23450/blox-fruits-stock?style=for-the-badge&logo=github&label=Stars&color=ffb02e&v=3)](https://github.com/SAMI23450/blox-fruits-stock/stargazers)
  [![Watchers](https://img.shields.io/github/watchers/SAMI23450/blox-fruits-stock?style=for-the-badge&logo=github&label=Watchers&color=2ea44f&v=3)](https://github.com/SAMI23450/blox-fruits-stock/watchers)
  [![Forks](https://img.shields.io/github/forks/SAMI23450/blox-fruits-stock?style=for-the-badge&logo=github&label=Forks&color=1f6feb&v=3)](https://github.com/SAMI23450/blox-fruits-stock/forks)
  [![Issues](https://img.shields.io/github/issues/SAMI23450/blox-fruits-stock?style=for-the-badge&logo=github&label=Issues&color=e5533b&v=3)](https://github.com/SAMI23450/blox-fruits-stock/issues)
  [![License](https://img.shields.io/github/license/SAMI23450/blox-fruits-stock?style=for-the-badge&label=License&color=success&v=3)](LICENSE)
  [![Last commit](https://img.shields.io/github/last-commit/SAMI23450/blox-fruits-stock?style=for-the-badge&logo=git&label=Last%20commit&color=8b5cf6&v=3)](https://github.com/SAMI23450/blox-fruits-stock/commits/main)

  [![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
  [![Vercel](https://img.shields.io/badge/Vercel-ready-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)
  [![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)
  [![Languages](https://img.shields.io/badge/Page-20%20languages-ff5722?style=for-the-badge&logo=googletranslate&logoColor=white)](#-the-web-page)
  [![Snippets](https://img.shields.io/badge/Snippets-17%20languages-ffb02e?style=for-the-badge&logo=code&logoColor=white)](#-code-snippets)

</div>

---

## 📖 What is this?

A small, self-contained stock tracker for **Blox Fruits**. It reads the current Normal and Mirage stock from public stock pages, adds Beli prices, rarity and fruit emojis, and serves everything as JSON. A plain web page shows the stock, and anyone can fetch it from the **GET API** button or from their own script.

There is no database and no build step. It runs on Node.js 18+ with no runtime dependencies, and it also runs on Vercel serverless functions or in Docker.

## ✨ Features

| | Feature | What it does |
|---|---|---|
| 🍎 | **Normal + Mirage stock** | Shows both shops with the right reset timer (4h / 2h, aligned to UTC). |
| 💰 | **Beli prices** | Uses the live price when the source has it, and a built-in fallback price for every fruit. |
| ⏱️ | **Reset countdowns** | Ticks down to the next stock change for both shops. |
| 🔌 | **JSON API** | `/api/stock` for scripts, bots and dashboards. No key needed. |
| 🌍 | **20 languages** | The whole page is translated, with flags in a language menu. Arabic is right-to-left. |
| 🧩 | **Code snippets** | 17 ready examples with your own API address filled in, each behind its own button. |
| 🕘 | **Stock history** | Keeps the last rotations so you can see what was in stock before. |
| 🔔 | **Discord alerts** | Sends a webhook message when a chosen fruit shows up. |
| 🚀 | **Anywhere hosting** | Vercel, Docker, or a plain Node.js server with HTTP or HTTPS. |

## 🚀 Quick start

```bash
node src/server.js
# open http://localhost:3000
```

That's it. There is nothing to install.

### Environment

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | Port the server listens on. |
| `POLL_INTERVAL_MS` | `90000` | How often the server refreshes the stock (minimum 30s). |
| `STOCK_API_URL` | built-in sources | Optional primary source or self-hosted API URL. |
| `DISCORD_WEBHOOK_URL` | none | Discord webhook for stock alerts. |
| `GOOD_FRUITS` | all mythical + legendary | Comma-separated fruit keys for alerts, e.g. `kitsune,dragon`. |
| `DATA_DIR` | `./data` | Where `history.json` is stored. |
| `HTTPS_KEY` / `HTTPS_CERT` | none | Cert files for native HTTPS. |
| `STOCK_USER_AGENT` | a browser user agent | User agent used when fetching stock pages. |

Copy `.env.example` to `.env` if you keep these in a file, or set them in your host's dashboard.

## 🔌 API

Base URL: `http://localhost:3000` (or your own domain).

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/stock` | Full stock: Normal, Mirage, prices, rarities, emojis and reset times. |
| `GET` | `/api/stock/normal` | Normal shop only. |
| `GET` | `/api/stock/mirage` | Mirage shop only. |
| `GET` | `/api/history?limit=24` | Recent stock rotations. |
| `GET` | `/api/health` | Health check. |

### Example response — `GET /api/stock`

```json
{
  "normal": {
    "items": [
      { "name": "Dragon", "price": 15000000, "key": "dragon", "rarity": "mythical", "unicode": "🐉" }
    ],
    "nextChangeAt": 1734638400000
  },
  "mirage": {
    "items": [],
    "nextChangeAt": 1734638400000
  },
  "updatedAt": 1734630000123,
  "source": "https://bloxfruit.io/blox-fruits-stock-today/"
}
```

| Field | Type | Meaning |
|---|---|---|
| `items[].name` | string | Fruit name. |
| `items[].price` | number \| null | Beli price. |
| `items[].key` | string \| null | Normalised fruit key, e.g. `t_rex`. |
| `items[].rarity` | string \| null | `common`, `uncommon`, `rare`, `legendary` or `mythical`. |
| `items[].unicode` | string \| null | Fruit emoji. |
| `nextChangeAt` | number | Unix time in ms when that shop resets. |
| `updatedAt` | number | Unix time in ms when the data was fetched. |
| `source` | string \| null | Page or API the data came from. |
| `error` | string | Only present when every source fails. |

## 🌍 The web page

The front end lives in `public/` and needs no framework.

- **Stock cards** — Normal and Mirage, with rarity colours and reset countdowns.
- **API card** — shows your current API address and a **GET API** button that fetches it and prints the JSON on the page.
- **Language menu** — every part of the page is translated. The choice is saved in the browser and detected from the browser language on the first visit.
- **Code examples** — one button per language. Each example uses the page's own `/api/stock` address and prints the stock with fruit emojis.

**Languages:** English, Español, Português, Français, Deutsch, Italiano, Nederlands, Polski, Русский, Türkçe, العربية, हिन्दी, Bahasa Indonesia, Tiếng Việt, ไทย, 日本語, 한국어, 简体中文, 繁體中文, Filipino.

## 🧩 Code snippets

All snippets are stored in [`public/snippets.js`](public/snippets.js). The page fills in the live API URL before you copy the code.

Python · JavaScript · TypeScript · cURL · PHP · Ruby · Go · Rust · Java · C# · C++ · Kotlin · Swift · Dart · Lua · Bash · PowerShell

To add a language, append one entry to `SNIPPETS`:

```js
{ id: 'crystal', name: 'Crystal', icon: '🔮', code: (url) => `puts "${url}"` }
```

## 🔔 Discord alerts

1. In your Discord server, open **Channel settings → Integrations → Webhooks** and create a webhook.
2. Copy its URL and set:

```env
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
GOOD_FRUITS=kitsune,dragon,dough,yeti,control,tiger
```

When a new rotation includes one of those fruits, the server posts an embed to the channel. `GOOD_FRUITS` is optional.

## ☁️ Deploy

### Vercel

1. Push the repo to GitHub.
2. In Vercel, choose **Add New → Project** and import the repo.
3. Deploy. `vercel.json` routes `/api/*` to the serverless functions in `api/` and serves the page from `public/`.

Serverless functions have no shared disk, so keep `history` and Discord alerts on a long-running server (Docker or VPS). On Vercel, `/api/stock` fetches fresh data and caches it in memory for 45 seconds per instance.

### Docker

```bash
docker compose up -d --build
# open http://localhost:3000
```

History is kept in the `fruitstock-data` volume. Without Compose:

```bash
docker build -t blox-fruits-stock .
docker run -d -p 3000:3000 -v fruitstock-data:/data \
  -e DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/... \
  --name blox-fruits-stock blox-fruits-stock
```

### VPS with HTTPS

Native certificates:

```bash
HTTPS_KEY=/etc/letsencrypt/live/domain/privkey.pem \
HTTPS_CERT=/etc/letsencrypt/live/domain/fullchain.pem \
PORT=443 node src/server.js
```

Or keep the server on port 3000 and put Caddy, nginx or Cloudflare in front of it. That is the easier option.

## 📁 Project layout

```
├── api/                 # Vercel serverless functions
│   ├── stock.js         #   /api/stock, /api/stock/normal, /api/stock/mirage
│   ├── history.js       #   /api/history
│   └── health.js        #   /api/health
├── src/
│   ├── server.js        # Node HTTP/HTTPS server (also serves public/)
│   ├── provider.js      # Fetch + parse stock sources
│   ├── catalog.js       # Fruit list, emojis, rarity, fallback prices
│   ├── history.js       # Rotation history on disk
│   └── discord.js       # Webhook notifier
├── public/
│   ├── index.html       # Page
│   ├── styles.css       # Styles
│   ├── app.js           # Stock display, API button, language menu
│   ├── i18n.js          # 20-language text
│   └── snippets.js      # 17 code examples
├── assets/logo.svg      # Logo
├── LICENSE              # GPL-3.0 license text
├── Dockerfile
├── docker-compose.yml
├── vercel.json
└── package.json
```

## 🤝 Contributing

Ideas, fixes and new translations are welcome.

1. Open an issue or start a pull request.
2. Keep the code dependency-free (Node.js built-ins only).
3. Test with `node src/server.js` before you open the pull request.

## 📄 License

This project is free software under the **GNU General Public License v3.0**. See [`LICENSE`](LICENSE) for the full text.

You can:

- **Use** it for anything, including commercially.
- **Study** the code and change it however you like.
- **Share** copies with anyone.
- **Publish** your changed versions.

If you share it or a changed version, you must:

- Keep the same **GPL-3.0** license and include the license text.
- **Publish the source code** of your version.
- State what you changed.

There is **no warranty**. The author is not liable for any damage. The software is provided "as is".

<sub>Blox Fruits is a Roblox game by Gamer Robot Inc. This project is unofficial and is not connected to Gamer Robot Inc. or Roblox Corporation.</sub>
