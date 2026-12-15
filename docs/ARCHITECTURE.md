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
  by the real object, and **indexes**: unique ones (no duplicate email, no double booking) and one per
  frequent list, so MongoDB doesn't read a whole collection.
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
    V["validate.js<br/>checks every field of the body"]
    C["Controller<br/>controllers/*.js"]
    MO["Mongoose model<br/>models/*.js"]
    E["errorHandler.js<br/>{ message }"]
    R --> M1 --> M2 --> U --> V --> C --> MO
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

  FE --> FEapp["src/App.jsx — routes (each page loaded on demand)<br/>src/main.jsx — entry"]
  FE --> FEctx["src/context/<br/>AuthContext, NotificationContext<br/>src/hooks/ — useLoad, useUrlFilters"]
  FE --> FEsvc["src/services/<br/>api.js (the only fetch), authService, config ..."]
  FE --> FEcmp["src/components/<br/>ProtectedRoute, layout, shared UI"]
  FE --> FEmod["src/modules/ — one folder per teammate<br/>lostfound · bookings · requests · progress · news<br/>(each: pages/ components/ services/)"]

  BE --> BEsrv["server.js — Express app, mounts the routes"]
  BE --> BEcfg["config/ — db.js (mongoose.connect), rules.js (every rule)"]
  BE --> BErt["routes/ — URL → middleware → controller"]
  BE --> BEmw["middleware/ — auth, requireRole, upload, validate, errorHandler"]
  BE --> BEct["controllers/ — the logic"]
  BE --> BEmd["models/ — 16 Mongoose schemas"]
  BE --> BEut["utils/ — fields, paginate, notify, grades, time ..."]
  BE --> BEsd["seed/seed.js — reference data only"]
  BE --> BEup["uploads/ — public photos<br/>proofs/ — private absence proofs"]
```

**Rule of the project:** a page never calls `fetch` itself. It calls a **service** function
(`modules/<module>/services/*.js`), which calls **`services/api.js`**, the one file that talks to the
API. The browser keeps **only the login token** in `localStorage`; every other piece of data is in MongoDB.

### Front-end routes

`App.jsx` declares 22 routes: 2 public, 19 protected and a 404 page. Five are **dynamic** (`:id`, read with
`useParams()`), so one record has its own address that can be refreshed, shared or opened from the bell.

| Route | Page | Roles |
| ----- | ---- | ----- |
| `/login`, `/signup` | LoginPage, SignupPage | public |
| `/`, `/profile`, `/schedule` | DashboardPage, ProfilePage, SchedulePage | all |
| `/news`, **`/news/:id`** | NewsPage, NewsItemPage | all |
| `/lost-found`, **`/lost-found/:id`** | LostFoundPage, ItemPage | all |
| `/rooms` | RoomBookingPage | all |
| `/exams`, **`/exams/:id`** | ExamsPage, ExamPage | all |
| `/office-hours` | OfficeHoursPage | student, professor |
| **`/professors/:id`** | ProfessorPage | all |
| `/requests`, **`/requests/:id`** | RequestsPage, RequestPage | student, admin |
| `/absences` | AbsencesPage | student, admin |
| `/calculator`, `/progress` | FinalCalculatorPage, DegreeProgressPage | student |
| `/my-courses` | MyCoursesPage | professor |
| `/admin` | AdminDashboardPage | admin |
| `*` | NotFoundPage | logged in |

- **Not logged in** → `/login`, then back to the page that was asked for.
- **Wrong role** → back to the dashboard, with a toast that says who the page is for.
- **Token expired while working** → `/login` with "Your session has expired. Please log in again."
- Every page loads its data with **`hooks/useLoad.js`**: spinner, then data, or the error with a "Try again" button.
- Filters and page numbers live in the address (`/requests?status=all&page=2`) thanks to `hooks/useUrlFilters.js`.

---

## 3. The Mongoose models (MongoDB collections)

Mongoose names the collection from the model: lower case + plural (`RoomReservation` → `roomreservations`).
Every document also gets `_id` (ObjectId), `createdAt` and `updatedAt` (`timestamps: true`) and `__v`.
When it is sent to the browser, `utils/toJSON.js` turns `_id` into `id` and removes `__v`
(and `User` also removes `passwordHash`).

| Model (`backend/models/`) | Collection | Main fields | References → | Created by |
| ------------------------- | ---------- | ----------- | ------------ | ---------- |
| `User` | `users` | `firstName`, `lastName`, `email` (unique, must end with `@medtech.tn`), `passwordHash`, `role` (`student` / `professor` / `admin`), `program`, `year` (1–5), `creditsCompleted`, `creditsRequired`, `department`, `office` | — | signup (students), seed (staff) |
| `Room` | `rooms` | `name` (unique), `type` (`lab` / `club` / `amphitheater`), `capacity`, `building`, `equipment[]` | — | seed, then Manage rooms (admin) |
| `Course` | `courses` | `code` (unique), `name`, `credits`, `maxAbsences`, `components[]` `{ name, weight }` (weights must add up to 100) | `professor → User` | seed |
| `ProgramCourse` | `programcourses` | `code` (unique), `name`, `credits`, `year` — the 34 courses of the degree (180 credits) | — | seed |
| `Enrollment` | `enrollments` | `scores[]` `{ name, score }` (null = not graded), `absences`, `maxAbsences` | `student → User`, `course → Course` | signup (one per course) |
| `RoomReservation` | `roomreservations` | `date`, `start`, `end` (1 hour), `purpose`, `people`, `status` (`booked` / `cancelled`) | `room → Room`, `user → User`, `cancelledBy → User` | Rooms page |
| `Availability` | `availabilities` | `dayOfWeek` (0–6), `start`, `end`, `slotMinutes` (15), `office` — a professor's weekly hours | `professor → User` | Office hours (professor) |
| `DayOff` | `dayoffs` | `date`, `reason` | `professor → User` | Office hours (professor) |
| `OfficeHourBooking` | `officehourbookings` | `date`, `start`, `end`, `office`, `course`, `reason`, `message`, `status` (`booked` / `cancelled` / `done` / `no_show`), `cancelReason` | `student → User`, `professor → User`, `cancelledBy → User` | Office hours (student) |
| `LostItem` | `lostitems` | `type` (`lost` / `found`), `title`, `description`, `category`, `place`, `date`, `photoUrl`, `status` (`open` / `returned`), `foundByName`, `returnedToName`, `returnedAt` | `postedBy → User`, `foundBy → User`, `returnedTo → User` | Lost & Found |
| `DocumentRequest` | `documentrequests` | `type` (`transcript`, `enrollment_certificate`, …), `otherText`, `language`, `copies` (1–3), `comment`, `status`, `history[]` `{ status, date, note, by }`, `adminNote`, `rejectReason` | `student → User`, `history.by → User` | Requests |
| `AbsenceJustification` | `absencejustifications` | `date`, `reason` (`medical` / `family` / `university` / `other`), `details`, `proofFile`, `proofName`, `status` (`pending` / `approved` / `rejected`), `rejectReason`, `reviewedAt` | `student → User`, `course → Course`, `reviewedBy → User` | Absences |
| `Exam` | `exams` | `type` (`midterm` / `final` / `makeup`), `date`, `start`, `end` | `course → Course`, `room → Room` | Exams (admin) |
| `ExamSeat` | `examseats` | `seat` ('07') | `exam → Exam`, `student → User` | Exams (admin, auto-assign) |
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

### Indexes

Without an index, MongoDB reads every document of a collection to answer a query. An index is a small sorted
list that leads straight to the right documents. Each index below exists for a query the app really makes.

| Collection | Index | Why |
| ---------- | ----- | --- |
| `users` | **unique** `email` · `role + lastName + firstName` | one account per email · the admin's list, in order |
| `courses` | **unique** `code` · `professor` | no duplicate · My courses |
| `programcourses` | **unique** `code` | no duplicate in the curriculum |
| `rooms` | **unique** `name` | no duplicate room |
| `enrollments` | **unique** `student + course` · `course` | enrolled once per course · the students of a course |
| `roomreservations` | **unique** `room + date + start` (only while booked) · `user + date` · `date + start` | no double booking · my reservations · the admin's list and one day of every room |
| `officehourbookings` | **unique** `professor + date + start` (only while booked) · `student + date` | no double booking · my bookings |
| `availabilities` | `professor + dayOfWeek` | free slots of a professor |
| `dayoffs` | **unique** `professor + date` | the same day off only once |
| `lostitems` | **text** `title + description` · `status + createdAt` · `postedBy + createdAt` | search · the board · "My posts" |
| `documentrequests` | `student + createdAt` · `status + createdAt` | my requests · the admin's queue |
| `absencejustifications` | `student + createdAt` · `status + createdAt` | my proofs · the admin's list |
| `exams` | `date + start` · `room + date` · `course + date` | the lists · room already taken? · a professor's exams |
| `examseats` | **unique** `exam + student` · **unique** `exam + seat` · `student` | one seat each · my exams |
| `news` | `date + createdAt` | newest first |
| `notifications` | `user + createdAt` | the bell, every 30 seconds for each user |

A text index only finds whole words ("backpack", not "backp"). When it finds nothing, the Lost & Found search
tries again with a regular expression (`addSearch` in `lostItemController.js`).

**What a reference is.** `RoomReservation.room` stores only the room's ObjectId
(`room: ObjectId('6b0a15d5…')`). When the controller calls `.populate('room', 'name building capacity')`,
Mongoose runs a second query on `rooms` and replaces the id by `{ name, building, capacity, id }` in the answer.

**Seed vs live data.** `npm run seed` writes only what a university already has: 1 admin, 3 professors,
6 rooms, 6 courses, 34 program courses. Everything else (students, bookings, requests, items…) is created
live in the app. The first passwords of the staff come from `backend/.env` (`SEED_ADMIN_PASSWORD`,
`SEED_PROFESSOR_PASSWORD`), never from the code. Running the seed again never undoes a change made in the app.

---

## 4. The API endpoints

Every URL starts with `/api`. "Logged in" = the `auth` middleware (valid JWT). A role in the "Who"
column = `requireRole(...)` on the route; "owner" checks are done inside the controller.

**79 endpoints:** 41 GET, 12 POST, 3 PUT, 13 PATCH, 10 DELETE. The rules they follow:

- **The URL names a thing, the method says the action.** No verb in a URL: cancelling a request is
  `PATCH /requests/:id` with `{ "status": "cancelled" }`, not `/requests/:id/cancel`.
- **One resource, five operations:** list, read one, create, edit, delete.
- **Requests, absence proofs and bookings are deleted only once they are closed.** A pending request or an
  upcoming booking must be cancelled first (409), so nobody's work disappears by mistake.
- **Long lists come page by page:** `?page=2&limit=10` → `{ items, page, pages, total }` (`utils/paginate.js`,
  100 per page at most). Filters and search run in MongoDB, not in the browser.
- **Every POST, PATCH and PUT that has a body is checked by `validate(rules)`** before the controller runs; unknown fields are dropped.

Errors always come back as `{ "message": "..." }`:

| Status | Meaning | Example |
| ------ | ------- | ------- |
| 400 | the request is wrong | a date that doesn't exist, no body, a field too long |
| 401 | not logged in, or token expired | |
| 403 | logged in, but not allowed | a student on an admin route, someone else's request |
| 404 | not found | `/requests/:id` of a deleted request |
| 409 | correct request, but the current state forbids it | hour already booked, cancelling a finished request |
| 500 | unexpected error | logged on the server; the browser only gets a general message |

### Auth, config, users, dashboard

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/health` | anyone | "is the API up?" | — |
| POST | `/api/auth/signup` | anyone | creates a **student** (bcrypt hash), enrolls them in the 6 courses, returns `{ token, user }` | User, Enrollment |
| POST | `/api/auth/login` | anyone | checks the password, returns `{ token, user }` | User |
| GET | `/api/auth/me` | logged in | the user of the token (restores the session after a refresh) | User |
| PATCH | `/api/auth/me` | logged in | edit my profile (name; also program and year for a student) | User |
| PUT | `/api/auth/me/password` | logged in | change my password (the current one is required) | User |
| GET | `/api/config` | anyone | the rules of `config/rules.js` (grades, request flow, booking rules, upload size) | — |
| GET | `/api/users` | admin | users, page by page `?search&role&page` | User |
| PATCH | `/api/users/:id` | admin | change a role `{ role }` (not your own; 409 for a professor who still teaches a course) | User |
| DELETE | `/api/users/:id` | admin | delete a user and their data; cancels their bookings and notifies the other person (same 409) | User + all |
| GET | `/api/admin/stats` | admin | counts per role, open lost / found, returned this month, items per category | User, LostItem |
| GET | `/api/dashboard` | logged in | home page numbers, different per role | many |
| GET | `/api/dashboard/badges` | logged in | the two small numbers of the menu (counts only) | DocumentRequest, AbsenceJustification, Enrollment |
| GET | `/api/notifications` | logged in | my 50 latest notifications | Notification |
| PATCH | `/api/notifications` | logged in | mark all mine as read `{ read: true }` | Notification |
| PATCH | `/api/notifications/:id` | owner | mark one as read `{ read: true }` | Notification |

### Module 1 — Lost & Found

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/lost-items` | logged in | page of items `?type&category&place&search&mine&page` | LostItem |
| POST | `/api/lost-items` | logged in | post an item (**multipart**, optional `photo`, image ≤ 5 MB) | LostItem |
| GET | `/api/lost-items/:id` | logged in | one item with its people | LostItem |
| PATCH | `/api/lost-items/:id` | owner | while open: edit (multipart), or `{ status: 'returned', finder / returnedTo }` (an email links the user and notifies them) | LostItem, Notification |
| DELETE | `/api/lost-items/:id` | owner or admin | delete (admin delete notifies the poster) | LostItem |

### Module 2 — Bookings (office hours and rooms)

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/professors` | logged in | all professors | User |
| GET | `/api/professors/:id` | logged in | one professor with their courses | User, Course |
| GET | `/api/professors/:id/slots` | logged in | free slots, **calculated** (weekly hours − days off − booked − < 2 h away) | Availability, DayOff, OfficeHourBooking |
| POST | `/api/office-hours` | student | book a slot (≥ 2 h before, max 2 upcoming per professor), notifies the professor | OfficeHourBooking |
| GET | `/api/office-hours/mine` | student | my bookings | OfficeHourBooking |
| GET | `/api/office-hours/meetings` | professor | my meetings | OfficeHourBooking |
| GET | `/api/office-hours/:id` | its student or professor | one meeting | OfficeHourBooking |
| PATCH | `/api/office-hours/:id` | its student or professor | cancel `{ status: 'cancelled', cancelReason }`; professor: `{ status: 'done' / 'no_show' }`; student: edit `{ course, reason, message }` | OfficeHourBooking |
| DELETE | `/api/office-hours/:id` | its student or professor | delete, closed meetings only (a no-show: professor only) | OfficeHourBooking |
| GET | `/api/office-hours/availability` | professor | my weekly hours + days off | Availability, DayOff |
| PUT | `/api/office-hours/availability` | professor | replace my weekly hours (two rows can't overlap) | Availability |
| POST | `/api/office-hours/days-off` | professor | add a day off (cancels that day's meetings, notifies) | DayOff |
| DELETE | `/api/office-hours/days-off/:date` | professor | remove a day off | DayOff |
| GET | `/api/rooms` | logged in | all rooms | Room |
| POST | `/api/rooms` | admin | add a room | Room |
| GET | `/api/rooms/:id` | logged in | one room | Room |
| PATCH | `/api/rooms/:id` | admin | edit a room (capacity never below what is already planned) | Room |
| DELETE | `/api/rooms/:id` | admin | delete a room; 409 while a reservation or an exam is planned in it | Room |
| GET | `/api/rooms/availability` | logged in | `?date=` every room with its hours 08:00–18:00 (free / booked / past) | Room, RoomReservation |
| POST | `/api/room-reservations` | logged in | book one hour (capacity, opening hours, not past, no double booking) | RoomReservation |
| GET | `/api/room-reservations/mine` | logged in | my reservations `?page&upcoming` | RoomReservation |
| GET | `/api/room-reservations` | admin | everyone's reservations `?page&upcoming` | RoomReservation |
| GET | `/api/room-reservations/:id` | owner or admin | one reservation | RoomReservation |
| PATCH | `/api/room-reservations/:id` | owner or admin | cancel `{ status: 'cancelled' }` (admin cancel notifies the owner); owner: edit `{ purpose, people }` | RoomReservation |
| DELETE | `/api/room-reservations/:id` | owner or admin | delete, only cancelled or finished | RoomReservation |

### Module 3 — Requests and absences

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| POST | `/api/requests` | student | ask for a document, notifies the admins | DocumentRequest |
| GET | `/api/requests/mine` | student | my requests with their timeline `?page` | DocumentRequest |
| GET | `/api/requests` | admin | the queue `?status&type&search&page` | DocumentRequest |
| GET | `/api/requests/:id` | its student or admin | one request with its timeline | DocumentRequest |
| PATCH | `/api/requests/:id` | its student or admin | admin: next status `{ status, note }` (flow of `rules.js`, reason required to reject, notifies); student while pending: edit, or `{ status: 'cancelled' }` | DocumentRequest, Notification |
| DELETE | `/api/requests/:id` | its student or admin | delete, only once collected, rejected or cancelled | DocumentRequest |
| POST | `/api/justifications` | student | justify an absence (**multipart**, `proof` image or PDF ≤ 5 MB), notifies the admins | AbsenceJustification |
| GET | `/api/justifications/mine` | student | my justifications `?page` | AbsenceJustification |
| GET | `/api/justifications` | admin | justifications to review `?status&course&search&page` | AbsenceJustification |
| GET | `/api/justifications/:id` | its student or admin | one justification | AbsenceJustification |
| GET | `/api/justifications/:id/proof` | its student or admin | the **private** proof file | AbsenceJustification |
| PATCH | `/api/justifications/:id` | its student or admin | while pending: admin `{ status: 'approved' }` (that enrollment's absences − 1) or `{ status: 'rejected', rejectReason }`, notifies; student: edit (multipart) | AbsenceJustification, Enrollment |
| DELETE | `/api/justifications/:id` | its student or admin | delete with its file, only once rejected | AbsenceJustification |

### Module 4 — Academic progress, exams, news

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/enrollments/me` | student | my 6 courses: components, my scores, absences, average | Enrollment, Course |
| PUT | `/api/enrollments/:id/scores` | professor (of that course) | save the scores (0–100 or empty), notifies the student | Enrollment |
| PATCH | `/api/enrollments/:id/absences` | professor (of that course) | `{ change: 1 / -1 }`, warns the student near the limit | Enrollment |
| GET | `/api/courses` | logged in | the 6 courses of the semester with their professor | Course |
| GET | `/api/courses/teaching` | professor | the courses I teach with every enrolled student | Course, Enrollment |
| GET | `/api/program-courses` | logged in | the curriculum (degree progress) | ProgramCourse |
| GET | `/api/exams/mine` | student | my exams with my seat | Exam, ExamSeat |
| GET | `/api/exams/teaching` | professor | exams of my courses | Exam |
| GET | `/api/exams` | admin | exams `?when=upcoming / past&page` | Exam |
| POST | `/api/exams` | admin | create an exam (409 if the room is taken at that time) | Exam |
| GET | `/api/exams/:id` | seated student, its professor, admin | one exam (a student also gets their seat) | Exam, ExamSeat |
| PATCH | `/api/exams/:id` | admin | edit it (same checks), notifies the seated students | Exam |
| DELETE | `/api/exams/:id` | admin | delete it and its seats, notifies the students | Exam, ExamSeat |
| GET | `/api/exams/:id/seats` | admin, its professor | the seat list | ExamSeat |
| POST | `/api/exams/:id/seats` | admin | give every enrolled student a seat (by last name), notifies each | ExamSeat |
| GET | `/api/news` | logged in | campus news, newest first `?page&limit` | News |
| POST | `/api/news` | admin | publish news, notifies every student | News |
| GET | `/api/news/:id` | logged in | one news item | News |
| PATCH | `/api/news/:id` | admin | edit news | News |
| DELETE | `/api/news/:id` | admin | delete news | News |

**Files.** `GET /uploads/<file>` serves the Lost & Found photos (public, `express.static`). Absence proofs are
**not** there: they are in `backend/proofs/` and only `GET /api/justifications/:id/proof` sends them.

---

## 5. Four actions traced through every layer

The JSON below is **real**: it was produced by these exact requests on the local database
(ids will be different on your machine). Collection documents are shown as MongoDB stores them
(what Compass shows); responses are shown as the browser receives them (`id` instead of `_id`).

### a) A student books a room

**1. React — the page and the modal**
- `frontend/src/modules/bookings/pages/RoomBookingPage.jsx`: the page shows the schedule of the chosen
  date (`useLoad` → `getRoomSchedule(date)`). Clicking a free hour stores `{ room, hour }` in the state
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
router.use(auth);                                     // every route below needs a logged-in user
router.post('/', validate(bookingRules), c.bookRoom);  // any role can book a room
```

**4. Middleware** — `backend/middleware/auth.js` reads `Authorization: Bearer …`, `jwt.verify()`s it with
`JWT_SECRET`, loads the user with `User.findById(payload.id)` and puts it in `req.user`.
No `requireRole`: students, professors and admins may all book a room. Then `validate(bookingRules)` checks that
the purpose is there, the number of people is a whole number and the date is a real day → 400 otherwise.

**5. Controller** — `bookRoom` in `backend/controllers/roomController.js`:
1. `Room.findById(roomId)` → 404 if the room doesn't exist.
2. `people ≤ room.capacity`, hour inside 08:00–18:00, not in the past → 400.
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

**7. Response** — `201 Created`, the room is populated (`.populate('room', 'name building capacity')`):

```json
{ "reservation": { "room": { "name": "Lab 1", "building": "Building A", "capacity": 30, "id": "6b0a15d56328a416f5a9b560" },
  "user": "6b0a284b49968fee35ed1a1e", "date": "2026-12-01", "start": "10:00", "end": "11:00",
  "purpose": "Web project team meeting", "people": 4, "status": "booked", "cancelledBy": null,
  "createdAt": "2026-11-28T01:03:08.114Z", "updatedAt": "2026-11-28T01:03:08.114Z",
  "id": "6b0a284c49968fee35ed1a25" } }
```

Booking the same hour again answers `409 { "message": "Sorry, this room was just booked for this hour." }`.

**8. The page updates** — `handleBook` shows a toast "Lab 1 booked: …", closes the modal
(`setToBook(null)`) and, in `finally`, calls `reloadAll()`, which fetches the schedule and "My reservations"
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

**3. Route** — `backend/routes/authRoutes.js`: `router.post('/signup', validate(signupRules), c.signup);`

**4. Middleware** — no `auth`: signup is public (there is no token yet). `express.json()` in `server.js`
has already turned the body into `req.body`; `validate(signupRules)` checks every field again (never trust the
browser) → 400 with a readable message.

**5. Controller** — `signup` in `backend/controllers/authController.js`:
1. `User.findOne({ email })` → 409 "An account with this email already exists."
2. `bcrypt.hash(password, 10)` — the password itself is never stored.
3. `User.create({ ..., passwordHash, role: 'student', creditsCompleted: 0, creditsRequired: 180 })` —
   `role` is written by the server, so sending `"role": "admin"` in the body has no effect.
4. `enrollInAllCourses(user._id)` (`backend/utils/enroll.js`): one `Enrollment` per course of the
   semester, every score `null`, 0 absences.
5. `jwt.sign({ id, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })` (7 days by default).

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
  const { request } = await api.patch(`/requests/${requestId}`, { status: newStatus, note });
  return toRequest(request);
}
```

```http
PATCH /api/requests/6b0a284c49968fee35ed1a26
Content-Type: application/json
Authorization: Bearer <admin token>

{ "status": "rejected", "note": "Your tuition payment for this semester is not registered yet." }
```

**3. Route** — `backend/routes/requestRoutes.js`:

```js
router.use(auth);
router.patch('/:id', validate(changeRules), c.updateRequest);   // new status, or edit
```

**4. Middleware** — `auth.js` loads the admin into `req.user`; `validate(changeRules)` refuses an unknown status.
There is no `requireRole` on this route, because the student uses the same URL to cancel or edit their own request:
the controller decides who may do what.

**5. Controller** — `updateRequest` → `changeStatus` in `backend/controllers/requestController.js`:
1. `findReadable()` loads the request → 404 if missing, 403 if it belongs to another student.
2. Only an admin can reject: a **student** sending the same request gets
   `403 { "message": "Only an administrator can change this status." }`, even if they rebuilt the button
   themselves. `rejected` without a note → 400.
3. `applyStatus()` checks the flow in `backend/config/rules.js`
   (`REQUEST_TRANSITIONS.pending = ['in_progress', 'rejected', 'cancelled']`), answers 409 if the flow forbids it, sets the status and pushes a
   line in `history` with `by: req.user._id`.
4. `request.rejectReason = note`, then `request.save()`.
5. `notify(request.student._id, 'Request rejected', ..., '/requests/<id>')` (`backend/utils/notify.js`) creates a `Notification`.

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
  link: '/requests/6b0a284c49968fee35ed1a26',   // the bell opens this exact request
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
router.post('/', photo, validate(formRules(false)), c.createItem);   // photo = uploadPhoto.single('photo')
```

**4. Middleware** — `auth.js` (logged in, any role), then **multer**
(`backend/middleware/upload.js`, `uploadPhoto`): accepts only JPG, PNG, WebP or GIF (`IMAGE_TYPES`) and at most 5 MB
(`MAX_UPLOAD_SIZE` in `config/rules.js`), saves the file in `backend/uploads/` under a **new random name**
(`1795827788200-4e0c5055.png` — the user's file name is never trusted), puts its info in `req.file` and the
text fields in `req.body`. A text file is refused with `400 "Please choose an image (JPG, PNG, WebP or GIF)."`; a 6 MB photo
with `400 "The file is too big (max 5 MB)."`. The extension is the one **we** give to each type, never the user's.
`validate` comes after multer, because multer is what reads the text fields of a form.

**5. Controller** — `createItem` in `backend/controllers/lostItemController.js`:
1. `checkNotFuture()` — the date can't be in the future.
2. `new LostItem({ ..., photoUrl: '/uploads/<file name>', postedBy: req.user._id })`.
3. `applyFinder()` — a FOUND item with an empty "finder" means the poster found it → `foundBy = poster`.
4. `item.save()` runs the schema validation (required title, category in the list…).
5. If anything fails, `errorHandler.js` **deletes** the photo multer already saved, so no orphan file stays on disk.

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
| Pretending to be someone else | After login the server gives a **JWT** `{ id, role }` signed with `JWT_SECRET` (in `.env`, never committed), valid **7 days** (`JWT_EXPIRES_IN`). Every protected request sends `Authorization: Bearer <token>`; `auth.js` verifies the signature and expiry, then **reloads the user from MongoDB** (a deleted account is refused at once). | `middleware/auth.js` |
| A student calling an admin URL directly | **Role checks on the server**: `requireRole('admin')` → 403. Hiding buttons in React (`ProtectedRoute`, `navigation.js`) is only for comfort; the server is the real guard. Ownership (only the poster edits an item, only the owner cancels a reservation, only the course's professor grades, only the student reads their request) is checked in the controllers. | `middleware/requireRole.js`, controllers |
| Making yourself admin at signup | The server writes `role: 'student'` itself, whatever the body says. Staff accounts come only from the seed; only an admin can change a role. | `authController.signup`, `userController` |
| Bad data | Checked in the React form (friendly), then on the server by `validate` (type, length, real dates; unknown fields are dropped), by the controller (business rules) and by the Mongoose schema. Unique indexes stop duplicates and double bookings even with two clicks at the same instant. | `middleware/validate.js`, `utils/fields.js`, models |
| Dangerous uploads | **multer**: one file per request, **max 5 MB**, only images (photos) or images/PDF (proofs), saved under a random name with an extension **we** choose, so an `.html` page announced as a picture can't run. `nosniff` stops the browser from guessing another type. Files are not committed, and a refused post deletes its file. | `middleware/upload.js`, `config/rules.js` |
| Reading someone's medical certificate | Proofs are outside the public folder. `GET /api/justifications/:id/proof` sends one only to its student or an admin, with `no-store` so the browser keeps no copy. The page downloads it with the token and shows it from a temporary `blob:` address. | `utils/files.js`, `justificationController.getProof` |
| Another website calling our API | CORS only allows `CLIENT_URL`. | `server.js` |
| Leaking server errors | `errorHandler.js` always answers `{ message }` with the right status; unexpected errors are logged on the server and the browser only gets "Something went wrong on the server." | `middleware/errorHandler.js` |
| Secrets in git | `MONGO_URI`, `JWT_SECRET` and the first staff passwords live in `backend/.env` (git-ignored); `.env.example` shows the format. The server refuses to start without `JWT_SECRET`. | `backend/.env.example`, `server.js` |

Logging out = deleting the token in the browser (`clearToken()`); a JWT cannot be "cancelled" on the server,
which is why it expires after 7 days. When that happens while the app is open, `api.js` receives a 401, forgets the
token and tells `AuthContext`, which goes back to `/login` with a message. To show it live: `JWT_EXPIRES_IN=1m`.
