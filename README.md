# ShiftBrief — Incident & Shift Handover Management System

ShiftBrief is a lightweight full-stack MERN application built for software engineering, IT support, and operations teams. It prevents critical context about open incidents, attempted fixes, and pending tasks from getting lost between shift changes.

## Features & Functionality
- **Authentication & Authorization:** Register, login, password hashing with `bcryptjs`, JWT session persistence, and protected routes with `engineer` / `admin` roles. Self-registration always creates an `engineer`; the demo `admin` comes from the seed script.
- **Dashboard Analytics:** Live incident totals, open/critical/resolved counts, pending handovers, runbook count, and recent incident activity powered by MongoDB Aggregation Pipelines.
- **Incident Management:** Create, filter, search, update status (`Open`, `Investigating`, `Monitoring`, `Resolved`), set severity (`Low`, `Medium`, `High`, `Critical`), log troubleshooting attempts, and delete incidents (reporter or admin only).
- **Shift Handovers:** Live preview of unresolved incidents using MongoDB aggregation, attach open incidents to a shift brief (`Morning`, `Evening`, `Night`), document attempted fixes/pending tasks, and let incoming engineers acknowledge handovers.
- **Runbook Library:** Create, categorize, search, edit, and delete reusable step-by-step troubleshooting guides (edit/delete: creator or admin only).

## Technologies Used
- **Frontend:** React.js (Vite), React Router, Axios
- **Backend:** Node.js, Express.js, Helmet, CORS, `express-validator`, `dotenv`
- **Database:** MongoDB (local), Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`

## Application Architecture
- `client/` — React frontend running on `http://localhost:5173`. Uses an Axios interceptor to attach JWT tokens automatically and `AuthContext` for session management.
- `server/` — Node/Express REST API running on `http://localhost:5000`. Organized into `config/`, `models/`, `controllers/`, `routes/`, and `middleware/` (JWT auth + centralized error handling).
- **MongoDB** — Local database (`shiftbrief`) storing `users`, `incidents`, `handovers`, and `runbooks`.

## Setup & Installation
### Prerequisites
- Node.js (v20+)
- MongoDB Community Server running locally on `127.0.0.1:27017`
- Git

### 1. Clone the repository
```bash
git clone https://github.com/GV2023001543/shiftbrief.git
cd shiftbrief
```

### 2. Start MongoDB
Make sure MongoDB is running locally on `127.0.0.1:27017` (the default), or use a MongoDB Atlas connection string in step 3.

### 3. Set up and run the server
```bash
cd server
npm install
cp .env.example .env   # on Windows cmd: copy .env.example .env
```
Edit `server/.env` and set a long random `JWT_SECRET` (the server refuses to start without one). `MONGO_URI`, `PORT`, and `CLIENT_ORIGIN` already have working local defaults.

Seed demo data (2 users, 5 incidents, 3 runbooks, 2 handovers). The seed is safe to re-run — existing records are kept, nothing is duplicated or deleted:
```bash
npm run seed
```

Start the API:
```bash
npm run dev     # development, auto-restarts with nodemon
# or
npm start       # plain node
```
The API runs on `http://localhost:5000`. Check it with `GET http://localhost:5000/api/health`.

### 4. Set up and run the client
In a second terminal:
```bash
cd client
npm install
npm run dev
```
The client runs on `http://localhost:5173` and talks to `http://localhost:5000/api` by default. To point it at a different API, copy `client/.env.example` to `client/.env` and change `VITE_API_URL`.

Other client commands: `npm run build` (production build), `npm run preview` (preview the build), `npm run lint`.

### 5. Demo logins (local development only)
Created by `npm run seed`:

| Role | Email | Password |
| --- | --- | --- |
| Engineer | `engineer@shiftbrief.local` | `password123` |
| Admin | `vishnu@shiftbrief.local` | `Password123` |

Change these before any real deployment. You can also register a new account from the UI — new accounts always get the `engineer` role.

## API Overview
All routes except register/login/health require an `Authorization: Bearer <token>` header.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Register (always `engineer` role) |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/dashboard` | Aggregated dashboard stats |
| GET | `/api/incidents?status=&severity=&search=` | List/filter incidents |
| POST | `/api/incidents` | Create incident |
| GET | `/api/incidents/:id` | One incident |
| PATCH | `/api/incidents/:id` | Update incident fields/status |
| POST | `/api/incidents/:id/troubleshooting` | Add troubleshooting note |
| DELETE | `/api/incidents/:id` | Delete (reporter or admin) |
| GET | `/api/handovers/preview` | Unresolved-incident summary |
| GET | `/api/handovers` | Handover history |
| POST | `/api/handovers` | Create handover |
| PATCH | `/api/handovers/:id/acknowledge` | Acknowledge (not your own) |
| GET | `/api/runbooks?category=&search=` | List/filter runbooks |
| POST | `/api/runbooks` | Create runbook |
| PATCH | `/api/runbooks/:id` | Update runbook (creator or admin) |
| DELETE | `/api/runbooks/:id` | Delete runbook (creator or admin) |
| GET | `/api/health` | API + database health |

## Deployment (Vercel + Render + MongoDB Atlas)
Frontend on Vercel, API on Render, database on MongoDB Atlas. All three have free tiers.

1. **Database (Atlas):** Create a free M0 cluster, a database user, and allow network access from `0.0.0.0/0` (Render IPs change; the database password protects it). Copy the connection string, keeping the database name: `mongodb+srv://<user>:<password>@<cluster>/shiftbrief?...`
2. **API (Render):** New > Blueprint > select this repo. `render.yaml` configures the service (`server/` root, `npm install`, `npm start`, health check `/api/health`, `JWT_SECRET` auto-generated). Enter `MONGO_URI` (Atlas string) and `CLIENT_ORIGIN` (your Vercel URL from step 3, no trailing slash) when prompted. Do not set `PORT` — Render injects it.
3. **Frontend (Vercel):** Import this repo, set Root Directory to `client`, and add environment variable `VITE_API_URL=https://<your-render-service>.onrender.com/api` (note the `/api` suffix). `client/vercel.json` rewrites all routes to `index.html` so React Router page refreshes work.
4. **Seed the deployed database (optional):** From your machine, point `server/.env` at Atlas, set strong `SEED_ENGINEER_PASSWORD` / `SEED_ADMIN_PASSWORD` values if you do not want the public README demo passwords to work on the deployed site, and run `npm run seed` once.
5. If you deployed the frontend after the API, update `CLIENT_ORIGIN` on Render to the exact Vercel URL — a mismatch causes CORS errors.

Note: Render's free tier spins the API down after 15 minutes idle; the first request after that takes about a minute to wake it.
