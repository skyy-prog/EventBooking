# Frontrow: Event Ticket Booking System

A full-stack app for discovering and booking concerts, conferences, sports and
theatre. The interesting part is the booking logic: seats are never oversold or
returned twice, even when requests arrive at the same moment.

![Landing page](docs/screenshots/landing.png)

## Features

**Visitors and users:** browse upcoming events, search by name or venue, filter by
category, date and price, book several tickets, view booking history, cancel before
an event starts.

**Admins:** create, edit and delete events, and add seats.

## Technology

| Part | Tools |
|---|---|
| API | Node.js, TypeScript, Express 5, Mongoose, Zod, JWT, bcrypt |
| Database | MongoDB (single-node replica set) |
| Web | React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide |
| Quality | Jest, Supertest, ESLint, Prettier, GitHub Actions |

## Architecture

```
React app ──HTTP/JSON──▶ routes → middleware → controllers → services → models ──▶ MongoDB
```

- **Routes** declare endpoints and which guards apply.
- **Middleware** handles authentication, roles, validation and errors.
- **Controllers** translate between HTTP and services.
- **Services** hold every business rule.

```
backend/src/    config, controllers, services, models, routes, middlewares,
                validators, utils, types, scripts, tests
frontend/src/   components, pages, layouts, services, hooks, context, types, utils
```

## Run it

Needs Node.js 22.12 or newer and Docker.

```bash
docker compose up -d --wait          # MongoDB, from the project root

cd backend                           # terminal 1
cp .env.example .env                 # then set JWT_SECRET (see below)
npm install
npm run seed                         # sample events
npm run create-admin -- "Your Name" you@example.com "a-strong-password"
npm run dev                          # http://localhost:4000

cd frontend                          # terminal 2
npm install
npm run dev                          # http://localhost:5173
```

On Windows PowerShell, `cp` works as written.

## Environment

`backend/.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 4000) |
| `MONGO_URI` | MongoDB connection string |
| `CLIENT_ORIGIN` | Web app address allowed by CORS |
| `JWT_SECRET` | Signs login tokens, at least 32 characters |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`frontend/.env` is optional: `VITE_API_URL` (default `http://localhost:4000/api`).

## MongoDB

`docker-compose.yml` runs MongoDB as a single-node replica set, which transactions
require. `docker compose down` stops it and keeps the data; add `-v` to erase it.
Port 27017 must be free. Without Docker, use a MongoDB Atlas cluster and put its
connection string in `MONGO_URI`.

## Tests

```bash
cd backend
npm test
```

Tests start their own temporary MongoDB (downloaded on install or first run), so
Docker is not needed for them. `npm run lint`, `npm run typecheck` and
`npm run build` work in both apps.

## API

Success: `{ "data": ... }`. Failure: `{ "error": { "code", "message", "details" } }`.
Send `Authorization: Bearer <token>` to protected routes. Prices are integers in
paise (`50000` = ₹500).

| Method | Endpoint | Access | Body |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `name`, `email`, `password` |
| POST | `/api/auth/login` | Public | `email`, `password` |
| GET | `/api/events` | Public | |
| GET | `/api/events/search` | Public | |
| GET | `/api/events/:id` | Public | |
| POST | `/api/events` | Admin | `eventCode`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`, `totalSeats`, optional `description`, `imageUrl`, `isFeatured` |
| PUT | `/api/events/:id` | Admin | any of the above except `totalSeats` |
| DELETE | `/api/events/:id` | Admin | refused if the event has bookings |
| POST | `/api/events/:id/add-seats` | Admin | `seats` |
| POST | `/api/events/:id/book` | User | `tickets` |
| GET | `/api/bookings/me` | User | |
| POST | `/api/bookings/:id/cancel` | Owner | |

List and search accept `q`, `category`, `from`, `to`, `minPrice`, `maxPrice`,
`featured`, `when` (`upcoming` or `all`), `page`, `limit` (up to 50).

## Technical decisions

**No overselling.** The naive approach reads the seat count, checks it, then saves.
Two requests can both read "5 seats" and both book 4. Instead, one conditional
update checks and subtracts in a single step:

```ts
Event.findOneAndUpdate(
  { _id, startsAt: { $gt: now }, availableSeats: { $gte: tickets } },
  { $inc: { availableSeats: -tickets } },
);
```

**Transactions.** The seat change and the booking record are saved together or not
at all. If two transactions touch the same event, MongoDB reports a write conflict
and one is retried against the new seat count.

**Single cancellation.** The status changes only `where status = 'confirmed'`, so
repeated cancel requests cannot return seats twice.

**Safe edits.** Event updates cannot touch seat counts; seats change only through
`$inc`, so an admin edit can't overwrite a booking made at the same moment.

**Other choices**
- Money is stored in paise to avoid floating-point rounding.
- Booking stores the ticket price at that moment.
- Unique indexes, not "check then insert", enforce unique emails and event codes.
- The token is kept in `localStorage`. This is simple but readable by injected
  scripts; an httpOnly cookie with CSRF protection would be the next step.
- A role change takes effect at the next login.
- No payment processing.

## Screenshots

| Browse | Event details |
|---|---|
| ![Events](docs/screenshots/events.png) | ![Details](docs/screenshots/event-details.png) |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin](docs/screenshots/admin.png) |

Events without a photo show generated artwork. Admins can add a photo link to any
event.
