# TradeBot

Telegram Mini App for the TradeBot trading bot. This repository currently contains the static frontend only. Account login, signals, and trade execution will run later on the user's home server and are not part of this app.

The interface follows the TradeBot Figma file. Copy on screen is Russian, as drawn.

**начать** opens Home. **Начать торговлю** shows the winning session from the design; stopping and starting again shows the losing session. The profile button opens История, Статистика, Стратегия, and Выйти. Strategy values stay in the browser until logout. Статистика is an empty screen in the file. Календарь, 13%SQUAD, and PocketOption have no further screen in the file.

## Frontend

The Mini App lives in `frontend/`. It is a Vite + React + TypeScript single-page app. Screens and trading data are local mock state. There is no API server and no secrets.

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

`vite build` writes static files to `frontend/dist`. Asset paths are relative, so the same folder can be hosted at a project URL such as `https://<user>.github.io/TradeBot/` or at the root of a user site.

## GitHub Pages

1. Build the app with `npm run build` inside `frontend/`.
2. In the repository on GitHub, open **Settings → Pages**.
3. Set the source to **GitHub Actions**.
4. Push to `main`. The workflow in `.github/workflows/pages.yml` publishes `frontend/dist`.

To preview the production build locally:

```bash
cd frontend
npm run preview
```
