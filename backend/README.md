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
  config/rules.js      EVERY rule in one place: grading (pass 45 / full credit 50, letter scale),
                       request status flow, booking rules, upload size. Sent to the browser by GET /api/config
  models/              one Mongoose model per file: User, Room, Course, ProgramCourse, Enrollment,
                       LostItem, Availability, DayOff, OfficeHourBooking, RoomReservation,
                       DocumentRequest, AbsenceJustification, Exam, ExamSeat, News, Notification
  controllers/         the logic of each route (one file per part of the app)
  routes/              Express routers (one per URL prefix: /api/auth, /api/lost-items...)
  middleware/          auth.js (checks the JWT), requireRole.js, upload.js (multer: photos, proofs),
                       validate.js (checks every field of the body), errorHandler.js
  utils/               small shared helpers: fields (the rules of validate), paginate, notify, grades,
                       time/slots, enroll, courseView, seatCounts, findStudents, text, httpError, toJSON, files
  seed/seed.js         reference data only (staff accounts, rooms, courses, curriculum)
  uploads/             Lost & Found photos, public (not committed to git)
  proofs/              absence proofs, PRIVATE: no URL serves this folder (not committed to git)
  .env                 secrets (not committed) — copy .env.example
```

A request goes through: `route` → `middleware` (auth, requireRole, upload, validate) → `controller` → `model` (MongoDB)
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
| `JWT_EXPIRES_IN` | `7d`                                             | how long a login lasts (`1m` to show the automatic logout) |
| `CLIENT_URL` | `http://localhost:5173`                              | the only website allowed to call the API (CORS) |
| `SEED_ADMIN_PASSWORD` | 8+ characters                               | first password of the admin account |
| `SEED_PROFESSOR_PASSWORD` | 8+ characters                           | first password of the 3 professors  |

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
- the 6 courses of the semester (professor, credits, max absences, grade components and weights)
- the curriculum: the 34 required courses of the degree (180 credits), for Degree progress

No students, grades, absences, requests, exams, news, lost items or bookings: all of it is created
live in the app. A student who signs up is enrolled in the 6 courses with **no scores and 0 absences**;
the professors enter the grades and absences on their **My courses** page.
The seed can be run again safely. Staff accounts and rooms are only created when they are missing, because they can
be edited in the app; courses and the curriculum are updated. Nothing is duplicated and students are never touched.

Logins:

| Role      | Email                      | Password     |
| --------- | -------------------------- | ------------ |
| admin | `admin@medtech.tn` | `SEED_ADMIN_PASSWORD` in `backend/.env` |
| professor | `sami.benali@medtech.tn` | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| professor | `leila.mansour@medtech.tn` | same |
| professor | `karim.haddad@medtech.tn` | same |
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
2. The server answers a **JWT** (valid 7 days, `JWT_EXPIRES_IN`) containing the user id and role, signed with `JWT_SECRET`.
3. The front end keeps **only the token** in localStorage (`frontend/src/services/api.js`).
4. Every request sends `Authorization: Bearer <token>`; `middleware/auth.js` verifies it and loads
   the user into `req.user`.
5. After a refresh, the app calls `GET /api/auth/me` to get the user back.
6. Logging out = deleting the token in the browser. An expired token does the same by itself: the API answers 401,
   `api.js` forgets the token and the app goes to `/login`.

## Endpoints

The full table (79 endpoints: who may call each one, what it does, which model) is in
[docs/ARCHITECTURE.md, section 4](../docs/ARCHITECTURE.md#4-the-api-endpoints). The rules they all follow:

- Every route except signup / login / health / config needs `Authorization: Bearer <token>`.
- No verb in a URL: a change of state is a `PATCH` on the resource, e.g. `PATCH /api/requests/:id` `{ "status": "cancelled" }`.
- Errors are always `{ "message": "..." }`: 400 invalid, 401 not logged in, 403 not allowed, 404 not found,
  409 the current state forbids it.
- Lists are paginated: `?page=2&limit=10` → `{ items, page, pages, total }`.
- Every body is checked by `validate(rules)` before the controller; unknown fields are dropped.

### Business rules, checked on the server

| Subject | Rule |
| ------- | ---- |
| Office hours | book or cancel **≥ 2 hours** before · **max 2 upcoming** meetings per student per professor · next **14 days** · no double booking (unique index) |
| Rooms | one-hour slots, 08:00–18:00 · people ≤ capacity · no double booking (unique index) · a room with something planned can't be deleted |
| Document requests | pending → in progress → ready → collected · pending / in progress → rejected (reason required) · pending → cancelled (the student) |
| Absence proofs | needs ≥ 1 absence in that course · one proof per course and date · approved → absences − 1 · file readable by its student and the admins only |
| Exams | a room holds one exam at a time · not in the past · seats by last name, refused if the room is too small |
| Deleting | requests, proofs and bookings only once closed · an **approved** proof stays, or the same absence could be removed twice |
| Users | nobody changes their own role or deletes themselves · a professor who teaches a course can't be deleted or lose their role |

## Quick test with curl

```bash
curl http://localhost:5001/api/health

curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@medtech.tn","password":"<SEED_ADMIN_PASSWORD>"}'

curl http://localhost:5001/api/auth/me                      # 401: no token
curl -X POST http://localhost:5001/api/auth/login             # 400: no body
curl http://localhost:5001/api/auth/me -H "Authorization: Bearer <token>"
```

See the data: `mongosh smu_journey_plus` then `db.users.find()`.
