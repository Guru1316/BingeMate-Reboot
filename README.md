# BingeMate

BingeMate is a mobile-first TV-series discovery and tracking app. It combines a React progressive web app with a Node.js/Express API and MongoDB Atlas. TMDB is used by the frontend for series metadata and artwork; account and personal activity data are handled by the backend.

## What you can do

- Discover, search, and browse TV series, seasons, and episodes.
- Create an account and use protected personal pages.
- Organize a library by status: Watching, Completed, On Hold, Dropped, or Plan to Watch.
- Save watchlist titles and favorites.
- Rate a series with half-star increments, independently from written reviews.
- Log episodes to a dated diary, mark rewatches, edit log dates, and see watched episodes.
- Write and edit reviews, mark spoiler-containing reviews, and reveal spoilers on demand.
- Create custom lists, follow other members, accept private-profile follow requests, view activity and notifications, and see personal statistics.
- Install the app as a PWA on supported browsers.

## Project layout

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        Environment and database configuration
│   │   ├── controllers/   HTTP request handlers
│   │   ├── middleware/    Authentication, validation, and error handling
│   │   ├── models/        Mongoose schemas and indexes
│   │   ├── routes/        Versioned API route groups
│   │   ├── services/      Application and database workflows
│   │   ├── utils/         Shared API utilities
│   │   └── validators/    Zod request schemas
│   ├── test/              Backend HTTP and validation tests
│   ├── .env.example       Safe configuration template
│   └── package.json
├── frontend/
│   ├── public/            App icons and static assets
│   ├── src/
│   │   ├── components/    Shared layout and series components
│   │   ├── context/       Authenticated account state and API actions
│   │   ├── hooks/         Shared React hooks
│   │   ├── services/      Backend API and TMDB clients
│   │   ├── App.jsx        Routes and feature pages
│   │   └── styles.css     App-wide responsive dark theme
│   ├── package.json
│   └── vite.config.js     Development server and API proxy
└── .gitignore
```

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm
- A MongoDB Atlas database and connection string
- A TMDB API key

## Configure environment

Create `frontend/.env` with your TMDB key:

```dotenv
VITE_TMDB_API_KEY=your_tmdb_api_key
```

Create `backend/.env` from `backend/.env.example` if it does not already exist. Set:

- `MONGODB_URI` to your Atlas connection string.
- `JWT_SECRET` to a private random value at least 32 characters long.
- `CLIENT_ORIGINS` to the frontend origin or origins.
- `PORT` and `NODE_ENV` as needed; local development defaults to port `4000`.

The backend validates its configuration and will not start with the example placeholders. Ensure the Atlas database user and network access rules permit connections from the machine or host running the backend.

**Keep real `.env` files private.** They are ignored by Git. The committed `.env.example` is only a template. `VITE_TMDB_API_KEY` is included in the browser build, so it is not a private server-side secret; manage its use through your TMDB account.

## Run locally

Open two terminals from the project root.

Backend terminal:

```sh
cd backend
npm install
npm run dev
```

Frontend terminal:

```sh
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to `http://127.0.0.1:4000`; keep the backend running in the other terminal. The API health check is at `/api/v1/health`.

## Useful commands

Run these from the corresponding folder:

| Folder | Command | Purpose |
| --- | --- | --- |
| `frontend` | `npm run dev` | Start the Vite development server |
| `frontend` | `npm run build` | Create the production frontend in `dist/` |
| `frontend` | `npm run preview` | Preview the production build locally |
| `backend` | `npm run dev` | Start the API with Node watch mode |
| `backend` | `npm start` | Start the API |
| `backend` | `npm test` | Run backend tests |

## Architecture and data

The frontend is React 19 with React Router and Vite. Its TMDB client lives in `frontend/src/services/tmdb.js`; its authenticated API client lives in `frontend/src/services/api.js`. User-created data is requested from the backend rather than stored as account data in browser storage.

The API is Express 5 and Mongoose, with endpoints under `/api/v1`. Routes delegate to controllers, services, and MongoDB models. Zod schemas validate incoming requests.

Key data is kept separate by purpose:

- `MediaEntry`: library status, watch progress, favorites, watchlist membership, and a series star rating.
- `DiaryEntry`: dated episode logs and rewatch state.
- `Review`: written review text and spoiler-warning state; rating is independent.
- Other models store users, sessions, custom lists, follows, activity, and notifications.

The API returns successful responses in a `data` envelope and errors in this shape:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "A readable explanation"
  }
}
```

## API overview

- Authentication: `/api/v1/auth`
- Profile, activity, notifications, statistics, and export: `/api/v1/users`
- Library, favorites, watchlist, and ratings: `/api/v1/library`
- Episode diary: `/api/v1/diary`
- Written reviews: `/api/v1/reviews`
- Custom lists and list items: `/api/v1/lists`
- People search and follow requests: `/api/v1/social`

Most list endpoints accept `page` and `limit`. See [backend/README.md](./backend/README.md) for endpoint details and setup notes.

## Authentication and deployment

Passwords are hashed by the backend. Authentication uses short-lived access tokens and rotating refresh tokens in HTTP-only cookies; refresh-token hashes are stored server-side. The API applies request validation, security headers, origin checks, CORS allowlisting, and authentication rate limiting.

For production, serve the frontend and API on the same site where possible, proxy `/api` to the backend, set the production frontend origins in `CLIENT_ORIGINS`, and use HTTPS. The Vite proxy is for local development, not production hosting.

The PWA caches the app shell and TMDB catalog/images for best-effort browsing. User account API requests are not included in the TMDB runtime cache.

## TMDB attribution

This product uses the TMDB API for TV-series metadata and imagery. BingeMate is not endorsed or certified by TMDB.
