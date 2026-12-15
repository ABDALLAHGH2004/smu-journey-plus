# SMU Journey+ — Architecture

How the app is built, and how one click in the browser ends up as a document in MongoDB.

- [1. The stack](#1-the-stack)
- [2. The 3 layers and the folders](#2-the-3-layers-and-the-folders)
- [3. The Mongoose models (MongoDB collections)](#3-the-mongoose-models-mongodb-collections)
- [4. The API endpoints](#4-the-api-endpoints)
- [5. Four actions traced through every layer](#5-four-actions-traced-through-every-layer)
- [6. Security](#6-security)

---

## 1. The stack

| Layer | Technology | Where | Runs on |
| ----- | ---------- | ----- | ------- |
| Front end | **React 19** + React Router + React-Bootstrap, built with **Vite** | `frontend/` | http://localhost:5173 |
| Back end (API) | **Node.js** + **Express 5** | `backend/` | http://localhost:5001 |
| Database | **MongoDB** (local server), accessed with **Mongoose** | database `smu_journey_plus` | `mongodb://127.0.0.1:27017` |

The three talk like this:

1. **React** never touches the database. It calls the API with `fetch('/api/...')` and sends or receives **JSON**.
2. **Express** receives the request, checks who is calling (JWT) and whether they are allowed (role),
   validates the data, then uses a **Mongoose model** to read or write.
3. **Mongoose** turns a JS object into a **MongoDB document** and saves it in a **collection**.

In development, Vite forwards `/api` and `/uploads` to port 5001 (`frontend/vite.config.js`), so the
browser thinks it talks to one server: no hard-coded server address, no CORS problem.

### Why MongoDB?

- **JSON all the way.** MongoDB stores documents (BSON, a binary JSON). The browser sends JSON, Express
  reads JSON, MongoDB stores JSON-like documents: there is no translation layer (no SQL tables to map).
- **Nested data fits naturally.** A document request keeps its whole timeline in a `history` array,
  an enrollment keeps its `scores` array, a room keeps its `equipment` list — inside the same document,
  no extra join tables.
- **Mongoose adds the structure we need**: a schema per model (types, `required`, `enum`, `min`/`max`,
  `match` for the email), **references** between documents (`ref: 'User'`) that `populate()` replaces
  by the real object, and **unique indexes** (no duplicate email, no double booking).
- **Easy to show.** MongoDB Compass shows each new document live during the demo.
- Free, runs locally, and it is the "M" of the classic **MERN** stack (MongoDB, Express, React, Node).

---

## 2. The 3 layers and the folders

### The path of a request

```mermaid
flowchart LR
  subgraph Browser["Browser — React (Vite) :5173"]
    P["Page / component<br/>modules/*/pages, components"]
    S["Service<br/>modules/*/services/*.js"]
    A["api.js<br/>fetch + JSON + token"]
    P -->|calls| S -->|calls| A
  end

  subgraph Server["Express API (Node.js) :5001"]
    R["Route<br/>routes/*Routes.js"]
    M1["auth.js<br/>checks the JWT"]
    M2["requireRole.js<br/>checks the role"]
    U["upload.js<br/>multer (files only)"]
    C["Controller<br/>controllers/*.js"]
    MO["Mongoose model<br/>models/*.js"]
    E["errorHandler.js<br/>{ message }"]
    R --> M1 --> M2 --> U --> C --> MO
    C -. error .-> E
  end

  subgraph DB["MongoDB — smu_journey_plus"]
    COL[("collections<br/>users, roomreservations,<br/>documentrequests, lostitems ...")]
  end

  A -->|"HTTP + JSON<br/>Authorization: Bearer token<br/>(Vite proxy /api → :5001)"| R
  MO -->|"insert / find / update"| COL
  COL -->|documents| MO
  C -->|"JSON response<br/>201 / 200 / 4xx"| A
```

### The folders

```mermaid
flowchart TB
  root["webproject/<br/>package.json — npm run dev / seed / build / lint"]
  root --> FE["frontend/ (React)"]
  root --> BE["backend/ (Express)"]
  root --> DOCS["docs/ — this file, demo script, defense notes"]

  FE --> FEapp["src/App.jsx — routes<br/>src/main.jsx — entry"]
  FE --> FEctx["src/context/<br/>AuthContext, NotificationContext"]
  FE --> FEsvc["src/services/<br/>api.js (the only fetch), authService, config ..."]
  FE --> FEcmp["src/components/<br/>ProtectedRoute, layout, shared UI"]
  FE --> FEmod["src/modules/ — one folder per teammate<br/>lostfound · bookings · requests · progress · news<br/>(each: pages/ components/ services/)"]

  BE --> BEsrv["server.js — Express app, mounts the routes"]
  BE --> BEcfg["config/ — db.js (mongoose.connect), rules.js (every rule)"]
  BE --> BErt["routes/ — URL → middleware → controller"]
  BE --> BEmw["middleware/ — auth, requireRole, upload, errorHandler"]
  BE --> BEct["controllers/ — the logic"]
  BE --> BEmd["models/ — 16 Mongoose schemas"]
  BE --> BEut["utils/ — notify, grades, time, enroll ..."]
  BE --> BEsd["seed/seed.js — reference data only"]
  BE --> BEup["uploads/ — photos and proofs"]
```

**Rule of the project:** a page never calls `fetch` itself. It calls a **service** function
(`modules/<module>/services/*.js`), which calls **`services/api.js`**, the one file that talks to the
API. The browser keeps **only the login token** in `localStorage`; every other piece of data is in MongoDB.

---

## 3. The Mongoose models (MongoDB collections)

Mongoose names the collection from the model: lower case + plural (`RoomReservation` → `roomreservations`).
Every document also gets `_id` (ObjectId), `createdAt` and `updatedAt` (`timestamps: true`) and `__v`.
When it is sent to the browser, `utils/toJSON.js` turns `_id` into `id` and removes `__v`
(and `User` also removes `passwordHash`).

| Model (`backend/models/`) | Collection | Main fields | References → | Created by |
| ------------------------- | ---------- | ----------- | ------------ | ---------- |
| `User` | `users` | `firstName`, `lastName`, `email` (unique, must end with `@medtech.tn`), `passwordHash`, `role` (`student` / `professor` / `admin`), `program`, `year` (1–5), `creditsCompleted`, `creditsRequired`, `department`, `office` | — | signup (students), seed (staff) |
| `Room` | `rooms` | `name` (unique), `type` (`lab` / `club` / `amphitheater`), `capacity`, `building`, `equipment[]` | — | seed |
| `Course` | `courses` | `code` (unique), `name`, `credits`, `maxAbsences`, `components[]` `{ name, weight }` (weights must add up to 100) | `professor → User` | seed |
| `ProgramCourse` | `programcourses` | `code` (unique), `name`, `credits`, `year` — the 34 courses of the degree (180 credits) | — | seed |
| `Enrollment` | `enrollments` | `scores[]` `{ name, score }` (null = not graded), `absences`, `maxAbsences` · unique (student, course) | `student → User`, `course → Course` | signup (one per course) |
| `RoomReservation` | `roomreservations` | `date`, `start`, `end` (1 hour), `purpose`, `people`, `status` (`booked` / `cancelled`) · unique (room, date, start) while booked | `room → Room`, `user → User`, `cancelledBy → User` | Rooms page |
| `Availability` | `availabilities` | `dayOfWeek` (0–6), `start`, `end`, `slotMinutes` (15), `office` — a professor's weekly hours | `professor → User` | Office hours (professor) |
| `DayOff` | `dayoffs` | `date`, `reason` · unique (professor, date) | `professor → User` | Office hours (professor) |
| `OfficeHourBooking` | `officehourbookings` | `date`, `start`, `end`, `office`, `course`, `reason`, `message`, `status` (`booked` / `cancelled` / `done` / `no_show`), `cancelReason` · unique (professor, date, start) while booked | `student → User`, `professor → User`, `cancelledBy → User` | Office hours (student) |
| `LostItem` | `lostitems` | `type` (`lost` / `found`), `title`, `description`, `category`, `place`, `date`, `photoUrl`, `status` (`open` / `returned`), `foundByName`, `returnedToName`, `returnedAt` | `postedBy → User`, `foundBy → User`, `returnedTo → User` | Lost & Found |
| `DocumentRequest` | `documentrequests` | `type` (`transcript`, `enrollment_certificate`, …), `otherText`, `language`, `copies` (1–3), `comment`, `status`, `history[]` `{ status, date, note, by }`, `adminNote`, `rejectReason` | `student → User`, `history.by → User` | Requests |
| `AbsenceJustification` | `absencejustifications` | `date`, `reason` (`medical` / `family` / `university` / `other`), `details`, `proofUrl`, `proofName`, `status` (`pending` / `approved` / `rejected`), `rejectReason`, `reviewedAt` | `student → User`, `course → Course`, `reviewedBy → User` | Absences |
| `Exam` | `exams` | `type` (`midterm` / `final` / `makeup`), `date`, `start`, `end` | `course → Course`, `room → Room` | Exams (admin) |
| `ExamSeat` | `examseats` | `seat` ('07') · unique (exam, student) and (exam, seat) | `exam → Exam`, `student → User` | Exams (admin, auto-assign) |
| `News` | `news` | `title`, `category`, `date`, `endDate`, `summary`, `body` | `createdBy → User` | News (admin) |
| `Notification` | `notifications` | `title`, `message`, `read`, `link` | `user → User` (who receives it) | the server, after an action that concerns someone else |

```mermaid
erDiagram
  User ||--o{ Enrollment : "student"
  Course ||--o{ Enrollment : "course"
  User ||--o{ Course : "professor teaches"
  User ||--o{ RoomReservation : "user"
  Room ||--o{ RoomReservation : "room"
  User ||--o{ OfficeHourBooking : "student / professor"
  User ||--o{ Availability : "professor"
  User ||--o{ DayOff : "professor"
  User ||--o{ LostItem : "postedBy / foundBy / returnedTo"
  User ||--o{ DocumentRequest : "student"
  User ||--o{ AbsenceJustification : "student"
  Course ||--o{ AbsenceJustification : "course"
  Course ||--o{ Exam : "course"
  Room ||--o{ Exam : "room"
  Exam ||--o{ ExamSeat : "exam"
  User ||--o{ ExamSeat : "student"
  User ||--o{ News : "createdBy"
  User ||--o{ Notification : "user"
```

**What a reference is.** `RoomReservation.room` stores only the room's ObjectId
(`room: ObjectId('6b0a15d5…')`). When the controller calls `.populate('room', 'name building')`,
Mongoose runs a second query on `rooms` and replaces the id by `{ name, building, id }` in the answer.

**Seed vs live data.** `npm run seed` writes only what a university already has: 1 admin, 3 professors,
6 rooms, 6 courses, 34 program courses. Everything else (students, bookings, requests, items…) is created
live in the app.

---

## 4. The API endpoints

Every URL starts with `/api`. "Logged in" = the `auth` middleware (valid JWT). A role in the "Who"
column = `requireRole(...)` on the route; "owner" checks are done inside the controller.
Errors always come back as `{ "message": "..." }`: 400 invalid data, 401 not logged in, 403 not allowed,
404 not found, 409 conflict (duplicate / already booked).

### Auth, config, users, dashboard

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/health` | anyone | "is the API up?" | — |
| POST | `/api/auth/signup` | anyone | creates a **student** (bcrypt hash), enrolls them in the 6 courses, returns `{ token, user }` | User, Enrollment |
| POST | `/api/auth/login` | anyone | checks the password, returns `{ token, user }` | User |
| GET | `/api/auth/me` | logged in | the user of the token (restores the session after a refresh) | User |
| GET | `/api/config` | anyone | the rules of `config/rules.js` (grades, request flow, booking rules, upload size) | — |
| GET | `/api/users` | logged in | list users (`?role=`); students may only list professors / admins | User |
| PATCH | `/api/users/:id/role` | admin | change a role (not your own) | User |
| DELETE | `/api/users/:id` | admin | delete a user and their data; cancels their bookings and notifies the other person | User + all |
| GET | `/api/admin/stats` | admin | counts per role, open lost / found, returned this month, items per category | User, LostItem |
| GET | `/api/dashboard` | logged in | home page numbers, different per role | many |
| GET | `/api/notifications` | logged in | my 50 latest notifications | Notification |
| PATCH | `/api/notifications/:id/read` | logged in (owner) | mark one as read | Notification |
| PATCH | `/api/notifications/read-all` | logged in | mark all as read | Notification |

### Module 1 — Lost & Found

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/lost-items` | logged in | list with filters `?type&category&place&search&mine` | LostItem |
| POST | `/api/lost-items` | logged in | post an item (**multipart**, optional `photo`, image ≤ 5 MB) | LostItem |
| PATCH | `/api/lost-items/:id` | owner | edit (multipart), only while open | LostItem |
| PATCH | `/api/lost-items/:id/return` | owner | mark as returned (links a user by email and notifies them) | LostItem, Notification |
| DELETE | `/api/lost-items/:id` | owner or admin | delete (admin delete notifies the poster) | LostItem |

### Module 2 — Bookings (office hours and rooms)

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/professors` | logged in | all professors | User |
| GET | `/api/professors/:id/slots` | logged in | free slots, **calculated** (weekly hours − days off − booked − < 2 h away) | Availability, DayOff, OfficeHourBooking |
| POST | `/api/office-hours` | student | book a slot (≥ 2 h before, max 2 upcoming per professor), notifies the professor | OfficeHourBooking |
| GET | `/api/office-hours/mine` | student | my bookings | OfficeHourBooking |
| GET | `/api/office-hours/meetings` | professor | my meetings | OfficeHourBooking |
| PATCH | `/api/office-hours/:id/cancel` | the student or the professor | cancel (professor must give a reason), notifies the other | OfficeHourBooking |
| PATCH | `/api/office-hours/:id/status` | professor | `done` / `no_show` | OfficeHourBooking |
| GET | `/api/office-hours/availability` | professor | my weekly hours + days off | Availability, DayOff |
| PUT | `/api/office-hours/availability` | professor | replace my weekly hours | Availability |
| POST | `/api/office-hours/days-off` | professor | add a day off (cancels that day's meetings, notifies) | DayOff |
| DELETE | `/api/office-hours/days-off/:date` | professor | remove a day off | DayOff |
| GET | `/api/rooms` | logged in | the 6 rooms | Room |
| GET | `/api/rooms/availability` | logged in | `?date=` every room with its hours 08:00–18:00 (free / booked / past) | Room, RoomReservation |
| POST | `/api/room-reservations` | logged in | book one hour (capacity, opening hours, not past, no double booking) | RoomReservation |
| GET | `/api/room-reservations/mine` | logged in | my reservations | RoomReservation |
| GET | `/api/room-reservations` | admin | everyone's reservations | RoomReservation |
| PATCH | `/api/room-reservations/:id/cancel` | owner or admin | cancel (admin cancel notifies the owner) | RoomReservation |

### Module 3 — Requests and absences

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| POST | `/api/requests` | student | ask for a document, notifies the admins | DocumentRequest |
| GET | `/api/requests/mine` | student | my requests with their timeline | DocumentRequest |
| PATCH | `/api/requests/:id/cancel` | student (owner) | cancel, only while pending | DocumentRequest |
| GET | `/api/requests` | admin | the queue `?status&type&search` | DocumentRequest |
| PATCH | `/api/requests/:id/status` | admin | move to the next status (flow of `rules.js`), reason required to reject, notifies the student | DocumentRequest, Notification |
| POST | `/api/justifications` | student | justify an absence (**multipart**, `proof` image or PDF ≤ 5 MB), notifies the admins | AbsenceJustification |
| GET | `/api/justifications/mine` | student | my justifications | AbsenceJustification |
| GET | `/api/justifications` | admin | all justifications | AbsenceJustification |
| PATCH | `/api/justifications/:id/approve` | admin | approve → that enrollment's absences − 1, notifies | AbsenceJustification, Enrollment |
| PATCH | `/api/justifications/:id/reject` | admin | reject with a reason, notifies | AbsenceJustification |

### Module 4 — Academic progress, exams, news

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/enrollments/me` | student | my 6 courses: components, my scores, absences, average | Enrollment, Course |
| GET | `/api/courses` | logged in | the 6 courses of the semester with their professor | Course |
| GET | `/api/program-courses` | logged in | the curriculum (degree progress) | ProgramCourse |
| GET | `/api/professor/courses` | professor | the courses I teach with every enrolled student | Course, Enrollment |
| PUT | `/api/professor/enrollments/:id/scores` | professor (of that course) | save the scores (0–100 or empty), notifies the student | Enrollment |
| PATCH | `/api/professor/enrollments/:id/absences` | professor (of that course) | absences + 1 / − 1, warns the student near the limit | Enrollment |
| GET | `/api/exams/mine` | student | my exams with my seat | Exam, ExamSeat |
| GET | `/api/exams/teaching` | professor | exams of my courses | Exam |
| GET | `/api/exams` | admin | all exams | Exam |
| POST | `/api/exams` | admin | create an exam (409 if the room is taken at that time) | Exam |
| DELETE | `/api/exams/:id` | admin | delete it and its seats, notifies the students | Exam, ExamSeat |
| GET | `/api/exams/:id/seats` | admin | the seat list | ExamSeat |
| POST | `/api/exams/:id/auto-seats` | admin | give every enrolled student a seat (by last name), notifies each | ExamSeat |
| GET | `/api/news` | logged in | campus news, newest first (`?limit=3`) | News |
| POST | `/api/news` | admin | publish news, notifies every student | News |
| DELETE | `/api/news/:id` | admin | delete news | News |

Static files: `GET /uploads/<file>` serves the uploaded photos and proofs (`express.static`).

---

## 5. Four actions traced through every layer

The JSON below is **real**: it was produced by these exact requests on the local database
(ids will be different on your machine). Collection documents are shown as MongoDB stores them
(what Compass shows); responses are shown as the browser receives them (`id` instead of `_id`).

### a) A student books a room

**1. React — the page and the modal**
- `frontend/src/modules/bookings/pages/RoomBookingPage.jsx`: the page shows the schedule of the chosen
  date (`useEffect` → `getRoomSchedule(date)`). Clicking a free hour stores `{ room, hour }` in the state
  `toBook`, which opens `BookRoomModal`.
- `frontend/src/modules/bookings/components/rooms/BookRoomModal.jsx`: controlled form (purpose, people).
  `handleSubmit` checks the fields (purpose required, 1 ≤ people ≤ capacity) then calls the prop
  `onBook({ purpose, people })`.
- Back in the page, `handleBook` calls the service:
  `bookRoom({ roomId: room.id, date, start: hour.start, purpose, people })`.

**2. Service → fetch** — `frontend/src/modules/bookings/services/roomService.js` → `services/api.js`

```js
// roomService.js
export async function bookRoom(data) {
  const { reservation } = await api.post('/room-reservations', data);
  return toReservation(reservation);
}
```

```http
POST /api/room-reservations
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...

{ "roomId": "6b0a15d56328a416f5a9b560", "date": "2026-12-01", "start": "10:00",
  "purpose": "Web project team meeting", "people": 4 }
```

**3. Express route** — `backend/server.js` mounts `app.use('/api/room-reservations', roomReservationRoutes)`;
`backend/routes/roomReservationRoutes.js`:

```js
router.use(auth);              // every route below needs a logged-in user
router.post('/', c.bookRoom);  // any role can book a room
```

**4. Middleware** — `backend/middleware/auth.js` reads `Authorization: Bearer …`, `jwt.verify()`s it with
`JWT_SECRET`, loads the user with `User.findById(payload.id)` and puts it in `req.user`.
No `requireRole`: students, professors and admins may all book a room.

**5. Controller** — `bookRoom` in `backend/controllers/roomController.js`:
1. `Room.findById(roomId)` → 404 if the room doesn't exist.
2. purpose required, `1 ≤ people ≤ room.capacity`, hour inside 08:00–18:00, not in the past → 400.
3. `RoomReservation.exists({ room, date, start, status: 'booked' })` → 409 if already taken.
4. `RoomReservation.create({ room, user: req.user._id, date, start, end: start + 1 h, purpose, people })`.
   If two people click at the same instant, the **unique index** (room, date, start while booked) makes the
   second insert fail with code 11000 → 409.

**6. Model and collection** — `backend/models/RoomReservation.js` → collection **`roomreservations`**:

```js
{
  _id: ObjectId('6b0a284c49968fee35ed1a25'),
  room: ObjectId('6b0a15d56328a416f5a9b560'),   // → rooms ("Lab 1")
  user: ObjectId('6b0a284b49968fee35ed1a1e'),   // → users (the student)
  date: '2026-12-01',
  start: '10:00',
  end: '11:00',
  purpose: 'Web project team meeting',
  people: 4,
  status: 'booked',
  cancelledBy: null,
  createdAt: ISODate('2026-11-28T01:03:08.114Z'),
  updatedAt: ISODate('2026-11-28T01:03:08.114Z'),
  __v: 0
}
```

**7. Response** — `201 Created`, the room is populated (`.populate('room', 'name building')`):

```json
{ "reservation": { "room": { "name": "Lab 1", "building": "Building A", "id": "6b0a15d56328a416f5a9b560" },
  "user": "6b0a284b49968fee35ed1a1e", "date": "2026-12-01", "start": "10:00", "end": "11:00",
  "purpose": "Web project team meeting", "people": 4, "status": "booked", "cancelledBy": null,
  "createdAt": "2026-11-28T01:03:08.114Z", "updatedAt": "2026-11-28T01:03:08.114Z",
  "id": "6b0a284c49968fee35ed1a25" } }
```

Booking the same hour again answers `409 { "message": "Sorry, this room was just booked for this hour." }`.

**8. The page updates** — `handleBook` shows a toast "Lab 1 booked: …", closes the modal
(`setToBook(null)`) and, in `finally`, calls `reload()`, which fetches the schedule and "My reservations"
again: the hour is now shown as booked. On an error, `api.js` throws `Error(message)` and the modal
shows it in an `Alert`.

---

### b) A student signs up

**1. React** — `frontend/src/pages/SignupPage.jsx`: a controlled form (`form` state, one `handleChange`
for every input via its `name`). `handleSubmit` runs `validate()` (MedTech email, program, year,
password ≥ 8 characters, both passwords equal), then calls `signup(...)` from **`useAuth()`**
(`frontend/src/context/AuthContext.jsx`), which calls `authService.signup(data)` and then `setUser(newUser)`.

**2. Service → fetch** — `frontend/src/services/authService.js`:

```js
export async function signup(data) {
  const { token, user } = await api.post('/auth/signup', data);
  saveToken(token);      // the ONLY thing kept in localStorage
  return user;
}
```

```http
POST /api/auth/signup
Content-Type: application/json

{ "firstName": "Yasmine", "lastName": "Trabelsi", "email": "yasmine.trabelsi@medtech.tn",
  "program": "Software Engineering", "year": 3, "password": "Student@2026" }
```

(`confirmPassword` is only checked in the browser; it is not sent.)

**3. Route** — `backend/routes/authRoutes.js`: `router.post('/signup', signup);`

**4. Middleware** — none: signup is public (there is no token yet). `express.json()` in `server.js`
has already turned the body into `req.body`.

**5. Controller** — `signup` in `backend/controllers/authController.js`:
1. Check the fields again (never trust the browser) → 400 with a readable message.
2. `User.findOne({ email })` → 409 "An account with this email already exists."
3. `bcrypt.hash(password, 10)` — the password itself is never stored.
4. `User.create({ ..., passwordHash, role: 'student', creditsCompleted: 0, creditsRequired: 180 })` —
   `role` is written by the server, so sending `"role": "admin"` in the body has no effect.
5. `enrollInAllCourses(user._id)` (`backend/utils/enroll.js`): one `Enrollment` per course of the
   semester, every score `null`, 0 absences.
6. `jwt.sign({ id, role }, JWT_SECRET, { expiresIn: '7d' })`.

**6. Models and collections** — `User` → **`users`**:

```js
{
  _id: ObjectId('6b0a284b49968fee35ed1a1e'),
  firstName: 'Yasmine',
  lastName: 'Trabelsi',
  email: 'yasmine.trabelsi@medtech.tn',
  passwordHash: '$2b$10$oJmpXwdZFT31p8QftELaIOTu.FtcqVbwz/iCW3FSFpNIi/mevBCSe',
  role: 'student',
  program: 'Software Engineering',
  year: 3,
  creditsCompleted: 0,
  creditsRequired: 180,
  createdAt: ISODate('2026-11-28T01:03:07.953Z'),
  updatedAt: ISODate('2026-11-28T01:03:07.953Z'),
  __v: 0
}
```

…and 6 documents in **`enrollments`**, for example:

```js
{
  _id: ObjectId('6b0a284b49968fee35ed1a1f'),
  student: ObjectId('6b0a284b49968fee35ed1a1e'),   // → users
  course: ObjectId('6b0a15d56328a416f5a9b566'),    // → courses
  scores: [ { name: 'Quizzes', score: null }, { name: 'Midterm', score: null },
            { name: 'Project', score: null }, { name: 'Final', score: null } ],
  absences: 0,
  maxAbsences: 4,
  createdAt: ISODate('2026-11-28T01:03:07.958Z'), updatedAt: ISODate('2026-11-28T01:03:07.958Z'), __v: 0
}
```

**7. Response** — `201 Created`. `passwordHash` is removed by the `toJSON` of `models/User.js`:

```json
{ "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMGEyODRi...",
  "user": { "firstName": "Yasmine", "lastName": "Trabelsi", "email": "yasmine.trabelsi@medtech.tn",
            "role": "student", "program": "Software Engineering", "year": 3,
            "creditsCompleted": 0, "creditsRequired": 180,
            "createdAt": "2026-11-28T01:03:07.953Z", "updatedAt": "2026-11-28T01:03:07.953Z",
            "id": "6b0a284b49968fee35ed1a1e" } }
```

**8. The page updates** — `AuthContext` does `setUser(newUser)`. Every component using `useAuth()`
re-renders; `SignupPage` now sees `user` and returns `<Navigate to="/" replace />`, so the student lands
on the dashboard with a "Welcome to SMU Journey+, Yasmine!" toast. After a refresh, `AuthContext`'s
`useEffect` calls `GET /api/auth/me` with the saved token to get the user back.

---

### c) The admin rejects a document request

(Before: the student posted `POST /api/requests { type: "transcript", language: "en", copies: 2, comment }`,
which created the request with `status: 'pending'` and notified the admins.)

**1. React** — `frontend/src/modules/requests/components/requests/AdminRequestQueue.jsx` lists the queue.
The admin clicks **Reject** on a card: the state `action = { request, newStatus: 'rejected' }` opens
`RequestActionModal.jsx`. Its `handleSubmit` refuses an empty reason ("Please give a reason for the
rejection."), then calls `onConfirm(note)`, which is the queue's `handleAction`:

```js
const updated = await changeRequestStatus(action.request.id, action.newStatus, note);
```

**2. Service → fetch** — `frontend/src/modules/requests/services/requestService.js`:

```js
export async function changeRequestStatus(requestId, newStatus, note) {
  const { request } = await api.patch(`/requests/${requestId}/status`, { status: newStatus, note });
  return toRequest(request);
}
```

```http
PATCH /api/requests/6b0a284c49968fee35ed1a26/status
Content-Type: application/json
Authorization: Bearer <admin token>

{ "status": "rejected", "note": "Your tuition payment for this semester is not registered yet." }
```

**3. Route** — `backend/routes/requestRoutes.js`:

```js
router.use(auth);
router.patch('/:id/status', admin, c.changeStatus);   // admin = requireRole('admin')
```

**4. Middleware** — `auth.js` loads the admin into `req.user`; `requireRole('admin')` checks
`req.user.role`. A **student** sending the same request gets `403 { "message": "You are not allowed to do this." }`
(tested) — even if they rebuilt the button themselves, the server refuses.

**5. Controller** — `changeStatus` in `backend/controllers/requestController.js`:
1. `rejected` without a note → 400.
2. `DocumentRequest.findById(req.params.id)` → 404 if missing.
3. `applyStatus()` checks the flow in `backend/config/rules.js`
   (`REQUEST_TRANSITIONS.pending = ['in_progress', 'rejected', 'cancelled']`), sets the status and pushes a
   line in `history` with `by: req.user._id`.
4. `request.rejectReason = note`, then `request.save()`.
5. `notify(request.student, 'Request rejected', ...)` (`backend/utils/notify.js`) creates a `Notification`.

**6. Models and collections** — the document in **`documentrequests`** is **updated** (same `_id`):

```js
{
  _id: ObjectId('6b0a284c49968fee35ed1a26'),
  student: ObjectId('6b0a284b49968fee35ed1a1e'),
  type: 'transcript',
  otherText: '',
  language: 'en',
  copies: 2,
  comment: 'For an exchange application',
  status: 'rejected',
  history: [
    { status: 'pending',  date: ISODate('2026-11-28T01:03:08.134Z'), note: '',
      by: ObjectId('6b0a284b49968fee35ed1a1e') },                       // the student
    { status: 'rejected', date: ISODate('2026-11-28T01:03:08.183Z'),
      note: 'Your tuition payment for this semester is not registered yet.',
      by: ObjectId('6b0a15d56328a416f5a9b55c') }                        // the admin
  ],
  adminNote: '',
  rejectReason: 'Your tuition payment for this semester is not registered yet.',
  createdAt: ISODate('2026-11-28T01:03:08.135Z'),
  updatedAt: ISODate('2026-11-28T01:03:08.184Z'),
  __v: 1
}
```

…and a new document in **`notifications`** for the student:

```js
{
  _id: ObjectId('6b0a284c49968fee35ed1a28'),
  user: ObjectId('6b0a284b49968fee35ed1a1e'),
  title: 'Request rejected',
  message: 'Your request "Transcript" was rejected. Reason: Your tuition payment for this semester is not registered yet.',
  read: false,
  link: '/requests',
  createdAt: ISODate('2026-11-28T01:03:08.185Z'), updatedAt: ISODate('2026-11-28T01:03:08.185Z'), __v: 0
}
```

**7. Response** — `200 OK` with the request, `student` and `history.by` populated:

```json
{ "request": { "student": { "firstName": "Yasmine", "lastName": "Trabelsi", "email": "yasmine.trabelsi@medtech.tn",
    "program": "Software Engineering", "year": 3, "id": "6b0a284b49968fee35ed1a1e" },
  "type": "transcript", "status": "rejected",
  "history": [
    { "status": "pending", "note": "", "by": { "firstName": "Yasmine", "lastName": "Trabelsi", "role": "student", "id": "6b0a284b49968fee35ed1a1e" }, "date": "2026-11-28T01:03:08.134Z" },
    { "status": "rejected", "note": "Your tuition payment for this semester is not registered yet.",
      "by": { "firstName": "Admin", "lastName": "MedTech", "role": "admin", "id": "6b0a15d56328a416f5a9b55c" }, "date": "2026-11-28T01:03:08.183Z" } ],
  "rejectReason": "Your tuition payment for this semester is not registered yet.",
  "id": "6b0a284c49968fee35ed1a26", "...": "..." } }
```

**8. The page updates** — admin side: toast "Request moved to "Rejected". The student was notified.",
the modal closes (`setAction(null)`), `reload()` fetches the queue again. Student side:
`NotificationContext` asks `GET /api/notifications` every 30 seconds, so the bell shows the new
notification, and the **Requests** page shows the card as *Rejected* with the reason and the timeline.

---

### d) A student posts a found item with a photo

**1. React** — `frontend/src/modules/lostfound/pages/LostFoundPage.jsx` → button **Post an item** opens
`components/ItemFormModal.jsx`. Picking a photo: the modal checks the type (image) and size (≤ 5 MB,
`MAX_UPLOAD_SIZE`, received from the server's `config/rules.js`; the server checks it again), keeps the `File` in the state `photoFile`, and shows a preview with
`FileReader.readAsDataURL`. `handleSubmit` calls `onSave({ type, title, description, category, place,
date, finder, photoFile })` = the page's `handleSave`, which calls `createItem(data)`.

**2. Service → fetch** — `frontend/src/modules/lostfound/services/lostFoundService.js`.
A file can't go inside JSON, so the service builds a **`FormData`**:

```js
function toFormData(fields) {
  const form = new FormData();
  ...                                                     // every text field
  if (fields.photoFile) form.append('photo', fields.photoFile);
  return form;
}
export async function createItem(itemData) {
  const { item } = await api.post('/lost-items', toFormData(itemData));
  return toItem(item);
}
```

`api.js` sees a `FormData` and lets the browser set the Content-Type itself:

```http
POST /api/lost-items
Authorization: Bearer <student token>
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary...

type=found · title=Black leather wallet · description=Found under a table, no cash inside.
category=other · place=Library · date=2026-11-28 · finder=(empty = "I found it")
photo=<wallet.png, image/png, binary>
```

**3. Route** — `backend/routes/lostItemRoutes.js`:

```js
router.use(auth);
router.post('/', uploadPhoto.single('photo'), c.createItem);
```

**4. Middleware** — `auth.js` (logged in, any role), then **multer**
(`backend/middleware/upload.js`, `uploadPhoto`): accepts only `image/*` and at most 5 MB
(`MAX_UPLOAD_SIZE` in `config/rules.js`), saves the file in `backend/uploads/` under a **new random name**
(`1795827788200-4e0c5055.png` — the user's file name is never trusted), puts its info in `req.file` and the
text fields in `req.body`. A text file is refused with `400 "Please choose an image file."`; a 6 MB photo
with `400 "The file is too big (max 5 MB)."`.

**5. Controller** — `createItem` in `backend/controllers/lostItemController.js`:
1. `checkFields()` — the date can't be in the future.
2. `new LostItem({ ..., photoUrl: '/uploads/<file name>', postedBy: req.user._id })`.
3. `applyFinder()` — a FOUND item with an empty "finder" means the poster found it → `foundBy = poster`.
4. `item.save()` runs the schema validation (required title, category in the list…).
5. If anything fails, the photo already saved by multer is **deleted** so no orphan file stays on disk.

**6. Model and collection** — `LostItem` → **`lostitems`** (the photo itself is a file in
`backend/uploads/`; MongoDB only stores its URL):

```js
{
  _id: ObjectId('6b0a284c49968fee35ed1a29'),
  type: 'found',
  title: 'Black leather wallet',
  description: 'Found under a table, no cash inside.',
  category: 'other',
  place: 'Library',
  date: '2026-11-28',
  photoUrl: '/uploads/1795827788200-4e0c5055.png',
  postedBy: ObjectId('6b0a284b49968fee35ed1a1e'),
  foundBy: ObjectId('6b0a284b49968fee35ed1a1e'),
  foundByName: '',
  status: 'open',
  returnedTo: null,
  returnedToName: '',
  returnedAt: null,
  createdAt: ISODate('2026-11-28T01:03:08.202Z'),
  updatedAt: ISODate('2026-11-28T01:03:08.202Z'),
  __v: 0
}
```

**7. Response** — `201 Created`, with `postedBy` and `foundBy` populated:

```json
{ "item": { "type": "found", "title": "Black leather wallet", "category": "other", "place": "Library",
  "date": "2026-11-28", "photoUrl": "/uploads/1795827788200-4e0c5055.png",
  "postedBy": { "firstName": "Yasmine", "lastName": "Trabelsi", "email": "yasmine.trabelsi@medtech.tn", "role": "student", "id": "6b0a284b49968fee35ed1a1e" },
  "foundBy":  { "firstName": "Yasmine", "lastName": "Trabelsi", "email": "yasmine.trabelsi@medtech.tn", "role": "student", "id": "6b0a284b49968fee35ed1a1e" },
  "status": "open", "id": "6b0a284c49968fee35ed1a29", "...": "..." } }
```

**8. The page updates** — `handleSave` shows "Item posted!", closes the modal and calls `reloadItems()`
(`GET /api/lost-items` with the current filters). The new card appears first; its `<img src="/uploads/…png">`
is served by `express.static` in `server.js` through the Vite proxy.

---

## 6. Security

| Threat | What we do | Where |
| ------ | ---------- | ----- |
| Stolen database reveals passwords | Passwords are hashed with **bcrypt** (random salt, 10 rounds, slow on purpose). Only `passwordHash` is stored; the `toJSON` of the User model removes it from every response. Login compares with `bcrypt.compare()`. | `controllers/authController.js`, `models/User.js` |
| Guessing which emails exist | Same message for "unknown email" and "wrong password": `401 Wrong email or password.` | `authController.login` |
| Pretending to be someone else | After login the server gives a **JWT** `{ id, role }` signed with `JWT_SECRET` (in `.env`, never committed), valid **7 days**. Every protected request sends `Authorization: Bearer <token>`; `auth.js` verifies the signature and expiry, then **reloads the user from MongoDB** (a deleted account is refused at once). | `middleware/auth.js` |
| A student calling an admin URL directly | **Role checks on the server**: `requireRole('admin')` → 403. Hiding buttons in React (`ProtectedRoute`, `navigation.js`) is only for comfort; the server is the real guard. Ownership (only the poster edits an item, only the owner cancels a reservation, only the course's professor grades) is checked in the controllers. | `middleware/requireRole.js`, controllers |
| Making yourself admin at signup | The server writes `role: 'student'` itself, whatever the body says. Staff accounts come only from the seed; only an admin can change a role. | `authController.signup`, `userController` |
| Bad data | Every field is checked twice: in the React form (friendly) and on the server (controller + Mongoose schema: `required`, `enum`, `min`/`max`, email `match`). Unique indexes stop duplicates and double bookings even with two clicks at the same instant. | models, controllers |
| Dangerous uploads | **multer**: one file per request, **max 5 MB**, only images (photos) or images/PDF (proofs), saved under a random name (never the user's name, so no `../` tricks), in `backend/uploads/` which is not committed. A refused post deletes its file. | `middleware/upload.js`, `config/rules.js` |
| Leaking server errors | `errorHandler.js` always answers `{ message }` with the right status; unexpected errors are logged on the server and the browser only gets "Something went wrong on the server." | `middleware/errorHandler.js` |
| Secrets in git | `MONGO_URI`, `JWT_SECRET` and `PORT` live in `backend/.env` (git-ignored); `.env.example` shows the format. The server refuses to start without `JWT_SECRET`. | `backend/.env.example`, `server.js` |

Logging out = deleting the token in the browser (`clearToken()`); a JWT cannot be "cancelled" on the server,
which is why it expires after 7 days.
