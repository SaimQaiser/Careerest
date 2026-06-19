# Career Simulator

Experience different careers through realistic workplace scenarios and decision-making.
A full-stack MVP with a Scandinavian-inspired UI: pick a career, work through real
on-the-job situations, earn XP, level up, and track everything on a dashboard.

```
┌─────────────────────────┐        ┌──────────────────────────┐
│  Frontend (React/Vite)  │  HTTP  │  Backend (Express)       │
│  Material UI + Axios     │ ─────► │  REST API                │
│  React Router            │        │      │                   │
└─────────────────────────┘        │      ▼                   │
                                    │  PostgreSQL              │
                                    └──────────────────────────┘
```

## Tech stack

| Layer    | Tools                                              |
|----------|----------------------------------------------------|
| Frontend | React, Vite, Material UI (only), React Router, Axios |
| Backend  | Node.js, Express                                   |
| Database | PostgreSQL                                         |

## Project structure

```
career-simulator/
├── backend/
│   └── src/
│       ├── controllers/     # request handlers
│       ├── routes/          # express routers
│       ├── services/        # XP/level + achievement logic
│       ├── models/          # SQL query functions
│       ├── database/        # pool, schema.sql, setup + seed scripts
│       ├── app.js           # express app
│       └── index.js         # server entry
└── frontend/
    └── src/
        ├── pages/           # Landing, Careers, Simulation, Dashboard
        ├── components/      # Navbar, CareerCard, ScenarioCard, ProgressCard,
        │                    #   AchievementCard, DashboardStats
        ├── services/        # axios api client + career icon helper
        ├── routes/          # AppRoutes
        └── theme/           # MUI theme (design tokens)
```

## Prerequisites

- Node.js 18+
- PostgreSQL 13+ running locally (or a connection string to a hosted instance)

## 1. Database + backend

```bash
cd backend
cp .env.example .env          # edit credentials if needed

# create the database once (psql example)
createdb career_simulator     # or: psql -c "CREATE DATABASE career_simulator;"

npm install
npm run db:reset              # applies schema.sql + seeds 5 careers / 20 scenarios
npm run dev                   # API on http://localhost:4000
```

Useful scripts:

- `npm run db:setup` — apply schema only
- `npm run db:seed`  — (re)seed data only
- `npm run db:reset` — schema + seed
- `npm run dev` / `npm start` — run the API

## 2. Frontend

```bash
cd frontend
cp .env.example .env          # default VITE_API_BASE_URL=/api uses the dev proxy
npm install
npm run dev                   # app on http://localhost:5173
```

The Vite dev server proxies `/api/*` to `http://localhost:4000`, so no CORS setup
is needed in development. To call the backend directly instead, set
`VITE_API_BASE_URL=http://localhost:4000` in `frontend/.env`.

## API reference

| Method | Path                         | Description                                   |
|--------|------------------------------|-----------------------------------------------|
| GET    | `/careers`                   | List all careers (with scenario counts)       |
| GET    | `/careers/:id/scenarios`     | A career and its scenarios + options          |
| POST   | `/simulation/answer`         | Submit `{ optionId }`; returns feedback + XP  |
| GET    | `/user-progress`             | Progress per career (`?careerId=` to scope)   |
| GET    | `/dashboard`                 | Aggregates, achievements, recent decisions    |
| GET    | `/health`                    | Service health check                          |

### `POST /simulation/answer`

Request:

```json
{ "optionId": 1 }
```

Response:

```json
{
  "feedback": "Strong move. Understanding the root cause...",
  "xpEarned": 20,
  "leveledUp": false,
  "progress": { "xp": 20, "level": 1, "percentToNextLevel": 20, "xpToNextLevel": 80, "nextLevelXp": 100 },
  "careerId": 1,
  "scenarioId": 1
}
```

## XP & levels

Cumulative XP needed to reach each level:

| Level | XP    |
|-------|-------|
| 1     | 0     |
| 2     | 100   |
| 3     | 250   |
| 4     | 500   |
| 5     | 1000  |

Beyond level 5, each level costs an additional 1000 XP.

## Database schema

`users`, `careers`, `scenarios`, `scenario_options`, `user_progress` as specified,
plus `user_decisions` (one row per answered scenario) which powers the dashboard's
"completed scenarios" and "recent decisions". Achievements are derived at request
time from progress and decisions, so no extra table is needed.

## Notes

- This MVP uses a single seeded demo user (no auth), which keeps the focus on the
  simulation. The API accepts an optional `userId` everywhere if you add auth later.
- All UI is built with Material UI only — no Tailwind, Bootstrap, or Chakra.
- Design tokens (palette, radius, typography) live in `frontend/src/theme/theme.js`.
```
