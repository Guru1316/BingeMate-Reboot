# BingeMate frontend

The mobile-first React 19/Vite client for BingeMate. TMDB is called directly by the frontend; accounts and user-generated data use the Express API in `../backend`.

## Setup

- Node.js 20.19+ or 22.12+, and npm
- Add `VITE_TMDB_API_KEY` to this folder's `.env`.
- Start the backend with `npm run dev` from `../backend`, then run `npm install` and `npm run dev` here.
- Vite proxies `/api` requests to `http://127.0.0.1:4000`.

The existing local `.env` was retained in this folder during the monorepo move and is not tracked by Git. Do not copy frontend secrets into the backend.

## Commands

- Development: `npm run dev`
- Production build: `npm run build`
- Preview: `npm run preview`

The app includes account authentication, library and episode tracking, reviews, custom lists, follows, activity, notifications, statistics, and account data export. These records are served by the backend and are no longer persisted as account data in browser storage.

## Progressive Web App and TMDB

The app can be installed from a compatible browser and caches the app shell, TMDB responses, and TMDB images. Cached catalog content is best-effort and does not replace a live TMDB connection. Deploy over HTTPS for installability outside localhost.

This project uses data from The Movie Database (TMDB) for TV metadata, posters, and backdrops.
