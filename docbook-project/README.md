# DocBook - Doctor Appointment Booking System

MERN stack: Express + Mongoose + JWT backend, React + Router + Context frontend, MongoDB. No UI or extra libraries beyond the spec (express, mongoose, dotenv, bcrypt, jsonwebtoken, cors / react, react-router-dom, Fetch API, Context API).

## Features
- **Roles:** Patient, Doctor, Admin.
- **Doctor profile** with specialisation and an editable **weekly availability** (Doctor dashboard > Availability).
- **Slot listing and booking**; double booking is prevented by a unique partial compound index (`doctor + date + timeSlot`, only while `booked`).
- **Status flow:** `booked` -> `completed` (doctor) or `cancelled` (patient / doctor / admin). Patients can **reschedule** a booked appointment.
- **Doctor dashboard:** today's, upcoming and past appointments, plus visits awaiting completion.
- **Admin monthly report** (MongoDB aggregation): appointments per doctor and cancellation rate, plus an all-appointments view.
- Responsive, accessible UI with automatic dark mode.

## Demo data
```bash
cd backend && npm run seed                       # local
docker compose exec backend npm run seed         # Docker
```
Creates `admin@`, `asha@`, `rohan@`, `priya@`, `imran@` and `patient@docbook.test`, all with password `Password123` (override with `SEED_PASSWORD`). Delete the demo accounts before any real deployment.

## How frontend and backend connect
The React app only calls relative URLs (`/api/...`). A proxy forwards them to Express:
- **Docker:** nginx (in the frontend container) serves the React build and reverse-proxies `/api/*` to `backend:5000`.
- **Local dev:** CRA's `"proxy"` field in `frontend/package.json` forwards `/api/*` to `localhost:5000`.

Same origin in both cases, so no CORS issues. Auth is a JWT in `localStorage`, sent as `Authorization: Bearer <token>`.

## Deploy to Render
One web service: Express serves both the API and the built React app (same origin, no CORS setup).
1. Create a free MongoDB Atlas cluster, add a database user, and under Network Access allow `0.0.0.0/0` (Render free instances have no fixed IP). Copy the connection string and add a database name, e.g. `mongodb+srv://USER:PASS@cluster.mongodb.net/docbook`.
2. Push this repo to GitHub/GitLab.
3. In Render: **New + > Blueprint**, select the repo. `render.yaml` configures everything.
4. When prompted, paste the Atlas string into `MONGO_URI`. `JWT_SECRET` is generated automatically.
5. After the build, open the `https://docbook-xxxx.onrender.com` URL. Health check: `/api/health`.

Notes: free instances sleep after ~15 min idle (first request is slow). The `docker-compose.yml` setup is unchanged and still works locally.

## Run with Docker
```bash
cp .env.example .env        # set JWT_SECRET
docker compose up --build
```
Open http://localhost:8080 (change with `WEB_PORT`). Containers run as non-root with dropped capabilities, read-only filesystems, healthchecks and log rotation; nginx sends security headers (CSP etc.). Stop with `docker compose down` (add `-v` to wipe the database).

## Run locally (no Docker)
```bash
# terminal 1 (needs MongoDB running locally)
cd backend && cp .env.example .env && npm install && npm start
# terminal 2
cd frontend && npm install && npm start      # http://localhost:3000
```

## API
| Method | Route | Auth |
|---|---|---|
| POST | `/api/auth/register` | - |
| POST | `/api/auth/login` | - |
| GET | `/api/auth/me` | any |
| GET | `/api/doctors?specialisation=` | - |
| GET | `/api/doctors/:id/slots?date=YYYY-MM-DD` | - |
| GET | `/api/doctors/me` | Doctor |
| PUT | `/api/doctors/me/availability` | Doctor |
| POST | `/api/appointments` | Patient |
| GET | `/api/appointments` | any (scoped by role) |
| PATCH | `/api/appointments/:id/cancel` | owner / doctor / Admin |
| PATCH | `/api/appointments/:id/complete` | treating Doctor |
| PATCH | `/api/appointments/:id/reschedule` | owning Patient |
| GET | `/api/admin/report?month=YYYY-MM` | Admin |
| GET | `/api/admin/overview` | Admin |
| GET | `/api/health` | - |

Doctors who register get default Mon-Fri availability (09:00-16:00 slots) which they can edit. Admin accounts can't be self-registered: use `npm run seed`, or promote a user in MongoDB.
