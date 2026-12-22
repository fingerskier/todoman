# Todoman

A modern, local-first Progressive Web App (PWA) todo list backed by **Dexie.js** and **Dexie Cloud** for private multi-device sync.

## Features

- **Two-Click Add**: Click **Add a todo...** (or press `N`), type your task, and click **Add** (or press `Enter`). Automatically inherits the active category filter and offers one-tap due-date chips.
- **Categories**: Color-coded categories with active counts, inline rename/recolor, and instant filtering.
- **Completed Status**: One-click completion toggle, `Active` / `Done` / `All` tabs, collapsible completed drawer, and one-click clear completed.
- **Optional Due Dates**: Quick presets (`Today`, `Tomorrow`, `+7d`) or custom date picker, with overdue/today visual badges and due-date-first sorting.
- **Fuzzy Search**: Instant typo-tolerant search across titles, categories, and due dates (powered by Fuse.js) with match highlighting (`/` or `Cmd/Ctrl+K`).
- **Private Dexie Cloud Sync + Offline First**: Works offline in IndexedDB with zero setup. Connect your Dexie Cloud database URL to sync private per-user data across devices, plus JSON export/import backup.

## Development

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm run typecheck
npm test
npm run build
```

## Enabling Dexie Cloud Sync

1. Create a Dexie Cloud database (`npx dexie-cloud create`) and whitelist your app origins (e.g., `http://localhost:5173` and `https://fingerskier.github.io`).
2. For local dev, copy `.env.example` to `.env.local` and set `VITE_DEXIE_CLOUD_URL=https://<your-db>.dexie.cloud`.
3. For GitHub Pages, add a repository variable named `DEXIE_CLOUD_URL` in GitHub Settings → Secrets and variables → Actions → Variables.
4. You can also paste your Dexie Cloud URL directly in the app's **Sync & Data** modal at runtime.
