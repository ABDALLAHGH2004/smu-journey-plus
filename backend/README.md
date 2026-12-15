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
  middleware/          auth.js (checks the JWT), requireRole.js, upload.js (multer: photos, proofs), errorHandler.js
  utils/               small shared helpers: notify(), notifyAdmins(), grades, time/slots, enroll,
                       courseView, httpError, toJSON, files
  seed/seed.js         reference data only (staff accounts, rooms, courses, curriculum)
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
- the 6 courses of the semester (professor, credits, max absences, grade components and weights)
- the curriculum: the 34 required courses of the degree (180 credits), for Degree progress

No students, grades, absences, requests, exams, news, lost items or bookings: all of it is created
live in the app. A student who signs up is enrolled in the 6 courses with **no scores and 0 absences**;
the professors enter the grades and absences on their **My courses** page.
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
| POST   | `/api/lost-items`             | logged in        | **multipart**: `type, title, description, category, place, date, finder, photo` | photo: images only, max 5 MB, saved in `uploads/`. FOUND post: `finder` empty = the poster found it |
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

### Config (public)

| Method | URL           | Notes |
| ------ | ------------- | ----- |
| GET    | `/api/config` | the rules of `config/rules.js`: `passGrade`, `fullCreditGrade`, `gradeScale`, `requestTransitions`, `openStatuses`, `bookingRules`, `maxUploadMb`, `maxUploadSize`. The React app loads it before showing anything |

### Document requests (Module 3)

Flow (`REQUEST_TRANSITIONS`): pending → in_progress → ready → collected · pending / in_progress → rejected
(reason required) · pending → cancelled (the student). Every change adds a `history` line `{ status, date, note, by }`.

| Method | URL                          | Who | Body / query | Notes |
| ------ | ---------------------------- | --- | ------------ | ----- |
| POST   | `/api/requests`              | student | `type, otherText, language, copies (1–3), comment` | `otherText` required for `other`; notifies the admins |
| GET    | `/api/requests/mine`         | student | — | newest first, with the timeline |
| PATCH  | `/api/requests/:id/cancel`   | student (owner) | — | only while pending |
| GET    | `/api/requests`              | admin | `?status=open\|all\|pending…&type&search` | `open` = pending + in progress + ready; search by student name / email |
| PATCH  | `/api/requests/:id/status`   | admin | `{ status, note }` | 400 if the flow forbids it; `rejected` needs a note (saved as `rejectReason`); notifies the student |

### Absences (Module 3)

| Method | URL                                  | Who | Body | Notes |
| ------ | ------------------------------------ | --- | ---- | ----- |
| POST   | `/api/justifications`                | student | **multipart**: `courseId, date, reason, details, proof` | proof: image or PDF, max 5 MB; date not in the future; needs ≥ 1 absence in that course; 409 duplicate (same course + date); notifies the admins |
| GET    | `/api/justifications/mine`           | student | — | |
| GET    | `/api/justifications`                | admin | — | with student and course |
| PATCH  | `/api/justifications/:id/approve`    | admin | — | that enrollment's absences − 1 (never below 0); notifies the student |
| PATCH  | `/api/justifications/:id/reject`     | admin | `{ reason }` (required) | notifies the student |

### Courses, grades and absences (Modules 3–4)

| Method | URL                                          | Who | Body | Notes |
| ------ | -------------------------------------------- | --- | ---- | ----- |
| GET    | `/api/enrollments/me`                        | student | — | my 6 courses: components with weight **and my score** (null = not graded), absences, average |
| GET    | `/api/program-courses`                       | logged in | — | the curriculum |
| GET    | `/api/professor/courses`                     | professor | — | the courses I teach, with every enrolled student |
| PUT    | `/api/professor/enrollments/:id/scores`      | professor of that course | `{ scores: [{ name, score }] }` | 0–100 or empty; notifies the student ("Grades updated") |
| PATCH  | `/api/professor/enrollments/:id/absences`    | professor of that course | `{ change: 1 \| -1 }` | never below 0; +1 notifies the student (warning at "1 more" / "eliminated") |

### Exams (Module 4)

| Method | URL                           | Who | Body | Notes |
| ------ | ----------------------------- | --- | ---- | ----- |
| GET    | `/api/exams/mine`             | student | — | my exams with my seat |
| GET    | `/api/exams/teaching`         | professor | — | exams of my courses, with the number of students |
| GET    | `/api/exams`                  | admin | — | all, with the number of seats |
| POST   | `/api/exams`                  | admin | `courseId, type, date, start, end, roomId` | 409 if the room already has an exam at an overlapping time |
| DELETE | `/api/exams/:id`              | admin | — | deletes the seats; notifies the seated students |
| GET    | `/api/exams/:id/seats`        | admin | — | seat list |
| POST   | `/api/exams/:id/auto-seats`   | admin | — | every enrolled student gets a seat (01, 02… by last name); 400 if the room is too small; notifies each student |

### News and dashboards

| Method | URL               | Who | Body / query | Notes |
| ------ | ----------------- | --- | ------------ | ----- |
| GET    | `/api/news`       | logged in | `?limit=3` | newest first |
| POST   | `/api/news`       | admin | `title, category, date, endDate, summary, body` | notifies every student |
| DELETE | `/api/news/:id`   | admin | — | |
| GET    | `/api/dashboard`  | logged in | — | depends on the role: student (courses + averages, open requests, upcoming exams + seat, news), professor (class averages, students to follow, exams), admin (counts per role, requests by status, proofs to review, Lost & Found, news) |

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
