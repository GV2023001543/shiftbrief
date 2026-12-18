# ShiftBrief — Incident & Shift Handover Management System

ShiftBrief is a lightweight full-stack MERN application built for software engineering, IT support, and operations teams. It prevents critical context about open incidents, attempted fixes, and pending tasks from getting lost between shift changes.

## Features & Functionality
- **Authentication & Authorization:** Register, login, password hashing with `bcryptjs`, JWT session persistence, and protected routes with `engineer` / `admin` roles.
- **Dashboard Analytics:** Live incident totals, open/critical/resolved counts, pending handovers, runbook count, and recent incident activity powered by MongoDB Aggregation Pipelines.
- **Incident Management:** Create, filter, search, update status (`Open`, `Investigating`, `Monitoring`, `Resolved`), set severity (`Low`, `Medium`, `High`, `Critical`), and log troubleshooting attempts.
- **Shift Handovers:** Live preview of unresolved incidents using MongoDB aggregation, attach open incidents to a shift brief (`Morning`, `Evening`, `Night`), document attempted fixes/pending tasks, and let incoming engineers acknowledge handovers.
- **Runbook Library:** Create, categorize, search, and delete reusable step-by-step troubleshooting guides.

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
git clone <your-public-github-repo-url>
cd shiftbrief