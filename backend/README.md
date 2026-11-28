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
  models/              one Mongoose model per file: User, Room, Course, LostItem, Availability,
                       DayOff, OfficeHourBooking, RoomReservation, Notification
  controllers/         the logic of each route (one file per part of the app)
  routes/              Express routers (one per URL prefix: /api/auth, /api/lost-items...)
  middleware/          auth.js (checks the JWT), requireRole.js, upload.js (multer), errorHandler.js
  utils/               small shared helpers: notify(), time/slot rules, httpError, toJSON, files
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

Every route except signup / login / health needs `Authorization: Bearer <token>`.
Errors are always `{ "message": "..." }` with the right status (400 invalid, 401 not logged in,
403 not allowed, 404 not found, 409 conflict / already taken).

### Auth

| Method | URL                | Who          | Body / query                                          | Success |
| ------ | ------------------ | ------------ | ----------------------------------------------------- | ------- |
| GET    | `/api/health`      | anyone       | —                                                     | `{ status: "ok" }` |
| POST   | `/api/auth/signup` | anyone       | `firstName, lastName, email, password, program, year` | `201 { token, user }` (always a student; 409 if the email exists) |
| POST   | `/api/auth/login`  | anyone       | `email, password`                                     | `{ token, user }` (401 wrong email or password) |
| GET    | `/api/auth/me`     | logged in    | —                                                     | `{ user }` |

### Lost & Found (Module 1)

| Method | URL                           | Who              | Body / query | Notes |
| ------ | ----------------------------- | ---------------- | ------------ | ----- |
| GET    | `/api/lost-items`             | logged in        | `?type=lost\|found&category&place&search&mine=true` | open first, newest first |
| POST   | `/api/lost-items`             | logged in        | **multipart**: `type, title, description, category, place, date, finder, photo` | photo: images only, max 1 MB, saved in `uploads/`. FOUND post: `finder` empty = the poster found it |
| PATCH  | `/api/lost-items/:id`         | poster           | multipart (same fields) + `removePhoto=true` | only while open; old photo file deleted |
| PATCH  | `/api/lost-items/:id/return`  | poster           | LOST: `{ finder }` · FOUND: `{ returnedTo }` (a name or a @medtech.tn email) | a known email links the user and notifies them |
| DELETE | `/api/lost-items/:id`         | poster or admin  | — | admin delete notifies the poster |

### Users and admin

| Method | URL                     | Who | Notes |
| ------ | ----------------------- | --- | ----- |
| GET    | `/api/users`            | admin | everyone |
| GET    | `/api/users?role=…`     | see notes | admin: any role · professor: any role · student: `professor` / `admin` only |
| PATCH  | `/api/users/:id/role`   | admin | `{ role }`, not your own |
| DELETE | `/api/users/:id`        | admin | not yourself; also deletes their posts, notifications, hours, and cancels their upcoming bookings (the other person is notified) |
| GET    | `/api/admin/stats`      | admin | users per role, open lost / found, returned this month, items per category |
| GET    | `/api/courses`          | logged in | the 6 program courses with their professor |

### Office hours (Module 2)

Rules (checked on the server, `utils/time.js`): book or cancel **≥ 2 hours** before ·
**max 2 upcoming** meetings per student per professor · students see the next **14 days** ·
**no double booking** (server check + partial unique index on professor + date + start where status = booked).

| Method | URL                                     | Who | Body / query | Notes |
| ------ | --------------------------------------- | --- | ------------ | ----- |
| GET    | `/api/professors`                       | logged in | — | name, department, office |
| GET    | `/api/professors/:id/slots`             | logged in | `?from=YYYY-MM-DD&to=YYYY-MM-DD` | **calculated**: weekly rows − days off − booked − less than 2 h away |
| POST   | `/api/office-hours`                     | student | `professorId, date, start, course, reason, message` | notifies the professor; 409 if just taken |
| GET    | `/api/office-hours/mine`                | student | — | with the professor's name |
| GET    | `/api/office-hours/meetings`            | professor | — | with the student's name |
| PATCH  | `/api/office-hours/:id/cancel`          | the student or the professor | `{ reason }` (required for the professor) | notifies the other person |
| PATCH  | `/api/office-hours/:id/status`          | professor | `{ status: "done" \| "no_show" }` | only after it started |
| GET    | `/api/office-hours/availability`        | professor | — | `{ office, weekly, exceptions }` |
| PUT    | `/api/office-hours/availability`        | professor | `{ office, rows: [{ day, start, end }] }` | replaces all the weekly rows |
| POST   | `/api/office-hours/days-off`            | professor | `{ date, reason }` | cancels that day's meetings and notifies the students |
| DELETE | `/api/office-hours/days-off/:date`      | professor | — | |

### Rooms (Module 2)

| Method | URL                                     | Who | Body / query | Notes |
| ------ | --------------------------------------- | --- | ------------ | ----- |
| GET    | `/api/rooms`                            | logged in | — | the 6 rooms |
| GET    | `/api/rooms/availability`               | logged in | `?date=YYYY-MM-DD` | each room with its hours 08:00–18:00 (free / booked / past) |
| POST   | `/api/room-reservations`                | logged in | `roomId, date, start, purpose, people` | capacity, opening hours, not past; 409 if taken (unique index) |
| GET    | `/api/room-reservations/mine`           | logged in | — | |
| GET    | `/api/room-reservations`                | admin | — | with who booked |
| PATCH  | `/api/room-reservations/:id/cancel`     | owner or admin | — | admin cancel notifies the owner |

### Notifications

| Method | URL                              | Who | Notes |
| ------ | -------------------------------- | --- | ----- |
| GET    | `/api/notifications`             | logged in | my 50 latest, newest first (the bell asks every 30 s) |
| PATCH  | `/api/notifications/:id/read`    | logged in | only my own |
| PATCH  | `/api/notifications/read-all`    | logged in | |
| POST   | `/api/notifications`             | logged in | **temporary until step 3**: `{ userId, title, message }`, used by Requests / Absences / News which are not on the server yet |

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
