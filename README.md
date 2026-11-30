# TradeBot

Telegram Mini App for the TradeBot trading bot. The Mini App is a static frontend. Account login and session state run on a small Node server that can later move to the home server.

The interface follows the TradeBot Figma file. Copy on screen is Russian, as drawn. Balance, trades, performance, and strategy fields stay empty until a real account session exists. The server does not invent those figures.

**начать** opens the Pocket Option sign-in screen. **Начать торговлю** asks the server to mark trading on, and only after that sign-in has succeeded. The profile button opens История, Статистика, Стратегия, and Выйти. Статистика is an empty screen in the file. Календарь and 13%SQUAD have no further screen in the file. PocketOption opens the official login page.

## Server

```bash
node server/index.mjs
```

Listens on `0.0.0.0:8787` (`PORT` and `HOST` override that). Sessions stay in memory. Nothing is written to disk. The Mini App is served over HTTPS, so the browser can call this API only at an HTTPS address. `http://127.0.0.1:8787` is reachable only on the same computer.

`POST /api/auth/login` takes the email and password from the Mini App and submits them once to Pocket Option's public form at `https://pocketoption.com/en/login/`. The password is not stored, logged, or returned. Pocket Option answers that request with `Captcha token not found` unless the request carries a captcha token minted on their own site. The server does not solve or bypass that captcha. It returns `409` with `code: "captcha_required"` and the Mini App offers a button that opens the official login page.

A successful Pocket Option redirect would mark the in-memory session as signed in and keep their cookies only in that process. Balance, account label, trades, and history still come back empty: this server does not scrape the cabinet.

`frontend/public/config.json` sets `apiBase` to the HTTPS address the Mini App calls. The published site uses `https://perry-pmc-glossary-jumping.trycloudflare.com`, a temporary tunnel to the API process running in this environment. That address stops working when that process stops.

On the home server, run `node server/index.mjs` behind a public HTTPS URL, put that URL in `apiBase`, and publish the frontend again. Extra browser origins can be allowed with `ALLOWED_ORIGINS`.

## Frontend

The Mini App lives in `frontend/`. It is a Vite + React + TypeScript single-page app. It only renders what the server returns.

```bash
cd frontend
npm install
npm run dev
```

The dev server prints a local URL (by default `http://localhost:5173`).

Production build:

```bash
cd frontend
npm run build
```

`vite build` writes static files to `frontend/dist`. Asset paths are relative, so the same folder can be hosted at `https://sudoabsolut.github.io/TradeBot/`.

## GitHub Pages

1. Build the app with `npm run build` inside `frontend/`.
2. In the repository on GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push to `main`, or to `cursor/telegram-mini-app-6e56`. The workflow in `.github/workflows/pages.yml` publishes `frontend/dist`.

To preview the production build locally:

```bash
cd frontend
npm run preview
```
