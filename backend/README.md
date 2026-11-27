# SMU Journey+ — Back end (Node.js + Express + MongoDB)

The API of SMU Journey+. The React app (in `../frontend`) calls it through `/api/...`.
Every record created in the app is saved in a real MongoDB database (`smu_journey_plus`).

```
webproject/
  package.json      "npm run dev" starts both apps, "npm run seed" fills the reference data
  frontend/         React (Vite) app            -> http://localhost:5173
  backend/          Express API (this folder)   -> http://localhost:5001
```

## Folder structure (MVC)

```
backend/
  server.js            starts Express, connects Mongoose, mounts the routes
  config/db.js         mongoose.connect() with clear logs
  models/              one Mongoose model per file (User, Room, Course)
  controllers/         the logic of each route (authController.js)
  routes/              Express routers (authRoutes.js -> /api/auth)
  middleware/          auth.js (checks the JWT), requireRole.js, errorHandler.js
  seed/seed.js         reference data only (staff accounts, rooms, courses)
  uploads/             files uploaded through the API (not committed to git)
  .env                 secrets (not committed) — copy .env.example
```

A request goes through: `route` → `middleware` (auth, requireRole) → `controller` → `model` (MongoDB)
→ JSON answer. Any error ends in `middleware/errorHandler.js`, which always answers `{ "message": "..." }`.

## 1. Install MongoDB (macOS, once)

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
brew services list            # mongodb-community should say "started"
```

Check it: `mongosh` opens a shell (type `exit` to leave).

## 2. Install the project

From the project root (`webproject/`):

```bash
npm run install:all              # root + backend + frontend packages
cp backend/.env.example backend/.env
```

Then edit `backend/.env`:

| Variable     | Example                                              | What it is                          |
| ------------ | ---------------------------------------------------- | ----------------------------------- |
| `MONGO_URI`  | `mongodb://127.0.0.1:27017/smu_journey_plus`         | MongoDB server + database name      |
| `JWT_SECRET` | a long random string                                 | signs the login tokens — keep it secret |
| `PORT`       | `5001`                                               | port of the API                     |

Make a random secret with:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

> **Why 5001 and not 5000?** On macOS, port 5000 is used by **AirPlay Receiver**
> (System Settings → General → AirDrop & Handoff). Requests to :5000 get a `403` from
> AirPlay instead of reaching Express. If you change `PORT`, also change the proxy target in
> `frontend/vite.config.js`.

## 3. Fill the reference data (seed)

```bash
npm run seed
```

It adds only what a university already has before anyone uses the app:

- 1 admin and the 3 professors (with department and office)
- the 6 rooms
- the 6 courses (professor, credits, max absences, grade components and weights)

No students, lost items, bookings or requests: those are created live in the app.
The seed can be run again safely: records are updated, never duplicated, and students are never touched.

Logins printed by the seed:

| Role      | Email                      | Password     |
| --------- | -------------------------- | ------------ |
| admin     | `admin@medtech.tn`         | `Admin@2026` |
| professor | `sami.benali@medtech.tn`   | `Prof@2026`  |
| professor | `leila.mansour@medtech.tn` | `Prof@2026`  |
| professor | `karim.haddad@medtech.tn`  | `Prof@2026`  |
| student   | create one on `/signup`    | your choice (8+ characters) |

## 4. Run the app

```bash
npm run dev
```

- `[api]` Express on http://localhost:5001 (nodemon restarts it on every save)
- `[web]` React on http://localhost:5173 — open this one in the browser

In development, Vite forwards `/api` and `/uploads` to the API (see `frontend/vite.config.js`),
so the front end just calls `fetch('/api/...')`.

Other commands (from the root): `npm run build`, `npm run lint`.

## 5. How login works

1. `POST /api/auth/login` checks the password with **bcrypt** (only the hash is stored).
2. The server answers a **JWT** (valid 7 days) containing the user id and role, signed with `JWT_SECRET`.
3. The front end keeps **only the token** in localStorage (`frontend/src/services/api.js`).
4. Every request sends `Authorization: Bearer <token>`; `middleware/auth.js` verifies it and loads
   the user into `req.user`.
5. After a refresh, the app calls `GET /api/auth/me` to get the user back.
6. Logging out = deleting the token in the browser.

## Endpoints so far

| Method | URL                | Auth           | Body                                                        | Success                | Errors |
| ------ | ------------------ | -------------- | ----------------------------------------------------------- | ---------------------- | ------ |
| GET    | `/api/health`      | —              | —                                                           | `200 { status: "ok" }` | — |
| POST   | `/api/auth/signup` | —              | `firstName, lastName, email, password, program, year`       | `201 { token, user }`  | `400` invalid field (non-@medtech.tn email, password < 8, year not 1–5…), `409` email already used |
| POST   | `/api/auth/login`  | —              | `email, password`                                           | `200 { token, user }`  | `400` missing field, `401` wrong email or password |
| GET    | `/api/auth/me`     | Bearer token   | —                                                           | `200 { user }`         | `401` no token / invalid / expired token |

Notes:

- Signup always creates a **student**: a `role` sent in the body is ignored. Professors and admins
  come from the seed.
- `user` never contains `passwordHash`; its id is sent as `id`.
- Any unknown `/api` URL answers `404 { message }`.
- `requireRole('admin')` (403 for other roles) is ready for the next steps.

## Quick test with curl

```bash
curl http://localhost:5001/api/health

curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@medtech.tn","password":"Admin@2026"}'

curl http://localhost:5001/api/auth/me                      # 401: no token
curl http://localhost:5001/api/auth/me -H "Authorization: Bearer <token>"
```

See the data: `mongosh smu_journey_plus` then `db.users.find()`.
