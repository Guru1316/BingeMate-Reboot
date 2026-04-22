# BingeMate backend

Express 5 and Mongoose API for BingeMate. User accounts, library state, diary entries, reviews, lists, follows, activity, and notifications are stored in MongoDB Atlas. TMDB requests are intentionally made by the frontend and are not proxied by this API.

## Setup

1. Fill in `MONGODB_URI` in `.env` with the Atlas URI for a database the application may use.
2. Replace `JWT_SECRET` with a private random value of at least 32 characters.
3. Add the development/deployment frontend origin(s) to `CLIENT_ORIGINS`.
4. Run `npm install`, then `npm run dev`.

The app refuses to start without a real MongoDB URI and JWT secret. Atlas network access rules and the database user must also permit the backend host. The `/api/v1/health` endpoint reports process and Mongo connection state; it does not expose credentials.

## API outline

- `POST /api/v1/auth/signup`, `login`, `logout`, `refresh`; `GET /api/v1/auth/me`
- `PATCH /api/v1/users/me`, `GET /api/v1/users/me/export`, `GET /api/v1/users/me/statistics`
- `GET/POST/PATCH/DELETE /api/v1/library`; favorite and watchlist endpoints are available under `/library/:seriesId`
- `GET/POST/PATCH/DELETE /api/v1/diary` (date-aware episode logs with rewatch flags and series/season filters)
- `GET/POST/PATCH/DELETE /api/v1/reviews` (written reviews and spoiler warnings)
- `PUT/DELETE /api/v1/library/:seriesId/rating` (standalone half-step ratings from 0.5 to 5)
- `GET/POST/PATCH/DELETE /api/v1/lists`, with list-item endpoints under `/lists/:listId/items/:seriesId`
- People search and follow requests are under `/api/v1/social`; activity and notification endpoints are under `/api/v1/users/me`

Private profiles require follow-request acceptance. Only accepted follows can view private profiles and appear in a member's activity feed.

List endpoints accept `page` and `limit` query parameters. API errors use `{ "error": { "code": "...", "message": "..." } }`.

## Authentication and connections

Passwords are hashed with bcrypt. Short-lived JWT access tokens and rotating opaque refresh tokens use HTTP-only, same-site cookies; refresh-token hashes are stored server-side and expire automatically. For easiest local and production cookie behavior, serve the frontend and API on the same site (the Vite development proxy already does this). Configure HTTPS in production.

The deployment environment is not specified, so the backend creates one long-lived shared MongoClient connection through Mongoose and retains the driver defaults. No custom pool sizes or timeouts are set. Monitor Atlas connection counts and request latency before tuning for a known production workload.
