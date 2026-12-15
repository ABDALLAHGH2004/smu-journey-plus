# SMU Journey+ — Presentation brief

Source material for the final CS324 presentation (Web Software Development, MedTech / SMU, Tunis).
Everything here was read from the code on branch `main`, commit `492c63c`, on 15 December 2026, after the rubric fixes.
`TODO` marks what the repository does not say and the team must fill in.

**How to use it:** one section per topic, in slide order. Pictures are in `screenshots/` (index at the end).

---

## 1. Project in one paragraph

University services are scattered: a student who lost a wallet, needs a transcript, wants to meet a professor or wants to know the score needed on a final has no single place to go. **SMU Journey+** is a web app that adds the services missing from the university's "SMU Journey" mobile app. One login serves three roles. **Students** post lost items, book rooms and office hours, request documents, justify absences and follow their grades and exams. **Professors** publish their weekly hours, manage meetings, and enter scores and absences. **Admins** process requests and absence proofs, plan exams and seats, publish news, and moderate users and posts. It is a full-stack app: React talks to an Express API, and every record is stored in MongoDB.

## 2. Team

| Member | Module owned |
| ------ | ------------ |
| Abdallah Ghalleb | TODO |
| Souha Gharsalli | TODO |
| Maram Romdhani | TODO |
| Mahdi Kamoun | TODO |

The "Owner" column of the table in `frontend/README.md` is empty. The four modules to assign:

1. Lost & Found + Admin dashboard (`modules/lostfound`)
2. Bookings: office hours and rooms (`modules/bookings`)
3. Requests & Absences (`modules/requests`)
4. Academic Progress (`modules/progress`)

Shared parts, also to credit: authentication, layout, notifications, news, dashboards.

## 3. Stack and tools

"Declared" is the range in `package.json`; "installed" is what `npm ls` reports on the development machine.

### Front end (`frontend/package.json`)

| Package | Declared | Installed | What it is for |
| ------- | -------- | --------- | -------------- |
| react, react-dom | ^19.3.1 | 19.3.1 | components, state, rendering |
| react-router-dom | ^7.18.6 | 7.18.6 | pages, dynamic and protected routes |
| react-bootstrap | ^2.10.10 | 2.10.10 | modals, forms, tabs, toasts as React components |
| bootstrap | ^5.3.9 | 5.3.9 | base CSS and grid, recolored with our variables |
| react-bootstrap-icons | ^1.11.6 | 1.11.6 | icons |
| vite (dev) | ^8.3.6 | 8.3.8 | dev server, `/api` proxy, production build |
| @vitejs/plugin-react (dev) | ^6.1.2 | 6.3.0 | JSX and fast refresh in Vite |
| oxlint (dev) | ^1.90.0 | 1.94.0 | linter (the project uses oxlint, not ESLint) |

### Back end (`backend/package.json`)

| Package | Declared | Installed | What it is for |
| ------- | -------- | --------- | -------------- |
| Node.js | 20 or newer (README) | 24.12.0 | runs the server |
| express | ^5.3.0 | 5.3.0 | routes and middleware; v5 forwards async errors by itself |
| mongoose | ^9.13.1 | 9.13.1 | schemas, validation, references, indexes |
| jsonwebtoken | ^9.0.3 | 9.0.3 | signs and checks the login token |
| bcryptjs | ^3.0.3 | 3.0.3 | hashes passwords (10 rounds) |
| multer | ^2.5.0 | 2.5.0 | receives photos and proofs (max 5 MB) |
| dotenv | ^18.0.10 | 18.0.10 | loads `backend/.env` |
| cors | ^2.8.6 | 2.8.6 | allows calls from another origin |

### Database and dev tools

| Tool | Version | What it is for |
| ---- | ------- | -------------- |
| MongoDB Community Server | 9.0.8 | stores all the data, locally on port 27017 |
| MongoDB Compass | 1.53.4 | shows the documents live during the demo |
| nodemon | ^3.1.14 (3.1.14) | restarts the API on every save |
| concurrently | ^10.0.7 (10.0.7) | `npm run dev` starts the API and React together |
| Playwright | 1.61.0 | browser checks and these screenshots; run from outside the project, not a dependency |
| taste-skill | 2.5.1 | design guidelines and checker used for the redesign; not a dependency |
| Git + GitHub | Git 2.55.0 | history, branches, shared repository |
| Claude Code | — | AI coding assistant: commit messages carry a `Co-Authored-By: Claude` line |

## 4. Features per module

### Account and access — all roles
- Students sign up with an `@medtech.tn` email; staff accounts come from the seed
- A new student is enrolled in the 6 courses of the semester automatically
- Passwords are hashed with bcrypt; the session is a JWT valid 7 days; when it expires, the app goes back to login with a message
- Profile page: change name, program, year and password
- Menus, pages and API routes depend on the role

### Module 1: Lost & Found — all roles
- Post a lost or found item with category, place, date and an optional photo (max 5 MB)
- Each item has its own page and address
- Search the text (MongoDB text index) and filter by type, category, place or "My posts"; 10 items per page
- Record who found it and who got it back; a MedTech email links the real user and notifies them
- The poster edits or closes the post; the poster or an admin deletes it

### Module 1: Admin dashboard — admin
- Counts of users per role, open lost and found items, items returned this month
- Bar chart of items per category
- Change a user's role or delete an account (their data is cleaned up and upcoming meetings cancelled)
- Moderate every Lost & Found post

### Module 2: Office hours — student, professor
- The professor sets weekly hours and days off; the server calculates free 15-minute slots
- The student books up to 14 days ahead, at least 2 hours before, with at most 2 upcoming meetings per professor
- Either side can cancel; the professor must give a reason, and the other person is notified
- The professor marks a past meeting as done or no-show

### Module 2: Room booking — all roles
- 6 rooms (labs, club rooms, amphitheaters), open 08:00–18:00, booked by the hour
- Free, taken, past and "Yours" hours visible for any date
- The admin adds, edits and deletes rooms; a room with something planned can't be deleted
- Capacity is checked, and double booking is impossible thanks to a unique index
- The admin sees every reservation and can cancel one

### Module 3: Document requests — student, admin
- Transcript, enrollment or attendance certificate, internship agreement, or other; French or English; 1 to 3 copies
- Fixed status flow: pending → in progress → ready → collected, or rejected / cancelled
- The student can edit or cancel a pending request, and delete a closed one
- Timeline showing who made each change, when, and with which note
- The admin queue filters by status and document, and searches by student; a rejection needs a reason

### Module 3: Absences — student, admin (recorded by the professor)
- Absences per course with the limit, and a warning one absence before elimination
- The student justifies an absence with an image or a PDF (max 5 MB); only they and the admins can open the file
- The admin approves (one absence is removed) or rejects with a reason
- The student is notified of each recorded absence and each decision

### Module 4: Academic progress — student, professor, admin
- **Final calculator** (student): the score needed on the final to pass (45) and for full credit (50), "Aim higher", "What if"
- **Degree progress** (student): credits done, in progress and remaining out of 180, with an estimated graduation semester
- **My courses** (professor): enter scores and absences for the courses they teach only
- **Exams**: the admin creates and edits exams and assigns seats automatically; the student sees the calendar, room, seat and countdown

### Shared services
- **Notifications** (all roles): created by the server, shown in the bell, refreshed every 30 seconds
- **Campus news** (all read, admin publishes): conferences, student life, research, announcements; every student is notified
- **Schedule** (all roles): student: exams, meetings and rooms in one list; professor: taught exams, meetings and rooms; admin: all room reservations
- **Global search** (all roles): pages, courses, rooms and professors, limited to what the role can open

## 5. Entity diagram

Picture: `screenshots/erd.png` (3840 px wide, drawn for 1920 px slides). It uses a simpler hand-made layout of the same 16 models, because the automatic Mermaid layout is too small to read on a slide.

```mermaid
erDiagram
  USER {
    ObjectId _id PK
    string email UK
    string firstName
    string lastName
    string passwordHash
    string role "student, professor, admin"
    string program "students"
    int year "1-5"
    int creditsCompleted
    int creditsRequired "180"
    string department "professors"
    string office "professors"
  }
  COURSE {
    ObjectId _id PK
    string code UK
    string name
    int credits
    ObjectId professor FK
    int maxAbsences
    array components "name, weight"
  }
  ENROLLMENT {
    ObjectId _id PK
    ObjectId student FK
    ObjectId course FK
    array scores "name, score"
    int absences
    int maxAbsences
  }
  ROOM {
    ObjectId _id PK
    string name UK
    string type "lab, club, amphitheater"
    int capacity
    string building
    array equipment
  }
  ROOM_RESERVATION {
    ObjectId _id PK
    ObjectId room FK
    ObjectId user FK
    ObjectId cancelledBy FK
    string date
    string start
    string end
    string purpose
    int people
    string status "booked, cancelled"
  }
  OFFICE_HOUR_BOOKING {
    ObjectId _id PK
    ObjectId student FK
    ObjectId professor FK
    ObjectId cancelledBy FK
    string date
    string start
    string end
    string course "text, not a ref"
    string reason
    string status
  }
  AVAILABILITY {
    ObjectId _id PK
    ObjectId professor FK
    int dayOfWeek "0-6"
    string start
    string end
    int slotMinutes "15"
  }
  DAY_OFF {
    ObjectId _id PK
    ObjectId professor FK
    string date
    string reason
  }
  LOST_ITEM {
    ObjectId _id PK
    ObjectId postedBy FK
    ObjectId foundBy FK
    ObjectId returnedTo FK
    string type "lost, found"
    string title
    string category
    string place
    string photoUrl
    string status "open, returned"
  }
  DOCUMENT_REQUEST {
    ObjectId _id PK
    ObjectId student FK
    string type
    string language "fr, en"
    int copies "1-3"
    string status
    array history "status, date, note, by"
    string rejectReason
  }
  ABSENCE_JUSTIFICATION {
    ObjectId _id PK
    ObjectId student FK
    ObjectId course FK
    ObjectId reviewedBy FK
    string date
    string reason
    string proofFile "private file"
    string status
  }
  EXAM {
    ObjectId _id PK
    ObjectId course FK
    ObjectId room FK
    string type "midterm, final, makeup"
    string date
    string start
    string end
  }
  EXAM_SEAT {
    ObjectId _id PK
    ObjectId exam FK
    ObjectId student FK
    string seat
  }
  NEWS {
    ObjectId _id PK
    ObjectId createdBy FK
    string title
    string category
    string date
    string summary
  }
  NOTIFICATION {
    ObjectId _id PK
    ObjectId user FK
    string title
    string message
    bool read
    string link
  }
  PROGRAM_COURSE {
    ObjectId _id PK
    string code UK
    string name
    int credits
    int year "1-5"
  }
  USER ||--o{ COURSE : "teaches"
  USER ||--o{ ENROLLMENT : "student"
  COURSE ||--o{ ENROLLMENT : "course"
  USER ||--o{ ROOM_RESERVATION : "user, cancelledBy"
  ROOM ||--o{ ROOM_RESERVATION : "room"
  USER ||--o{ OFFICE_HOUR_BOOKING : "student, professor, cancelledBy"
  USER ||--o{ AVAILABILITY : "professor"
  USER ||--o{ DAY_OFF : "professor"
  USER ||--o{ LOST_ITEM : "postedBy, foundBy, returnedTo"
  USER ||--o{ DOCUMENT_REQUEST : "student, history.by"
  USER ||--o{ ABSENCE_JUSTIFICATION : "student, reviewedBy"
  COURSE ||--o{ ABSENCE_JUSTIFICATION : "course"
  COURSE ||--o{ EXAM : "course"
  ROOM ||--o{ EXAM : "room"
  EXAM ||--o{ EXAM_SEAT : "exam"
  USER ||--o{ EXAM_SEAT : "student"
  USER ||--o{ NEWS : "createdBy"
  USER ||--o{ NOTIFICATION : "user"
```

**Reading it.** 1-N: one User has many RoomReservations. N-1 is the same link seen from the other side: each reservation belongs to one User and one Room. N-N goes through a middle model: User ↔ Course through `Enrollment`, User ↔ Exam through `ExamSeat`. `ProgramCourse` (the curriculum) has no reference; pages match it to a course by its code.

### Models, collections and indexes

Every model also has `_id` with its default index, plus `createdAt` and `updatedAt`.

| Model | Collection | Key fields | References | Indexes | Why |
| ----- | ---------- | ---------- | ---------- | ------- | --- |
| User | `users` | email, passwordHash, role, program, year | — | unique `email`; `role + lastName + firstName` | one account per email; the admin's user list |
| Course | `courses` | code, name, credits, components[], maxAbsences | professor → User | unique `code`; `professor` | no duplicate; My courses |
| ProgramCourse | `programcourses` | code, name, credits, year | — | unique `code` | no duplicate in the curriculum |
| Enrollment | `enrollments` | scores[], absences, maxAbsences | student → User, course → Course | unique `student + course`; `course` | enrolled once per course; students of a course |
| Room | `rooms` | name, type, capacity, building, equipment[] | — | unique `name` | no duplicate room |
| RoomReservation | `roomreservations` | date, start, end, purpose, people, status | room → Room; user, cancelledBy → User | unique `room + date + start`, partial: `status = booked`; `user + date`; `date + start` | no double booking; my reservations; admin list |
| OfficeHourBooking | `officehourbookings` | date, start, end, course (text), reason, status | student, professor, cancelledBy → User | unique `professor + date + start`, partial: `status = booked`; `student + date` | no double booking; my bookings |
| Availability | `availabilities` | dayOfWeek, start, end, slotMinutes, office | professor → User | `professor + dayOfWeek` | free slots |
| DayOff | `dayoffs` | date, reason | professor → User | unique `professor + date` | the same day off only once |
| LostItem | `lostitems` | type, title, category, place, date, photoUrl, status | postedBy, foundBy, returnedTo → User | **text** `title + description`; `status + createdAt`; `postedBy + createdAt` | search; the board; "My posts" |
| DocumentRequest | `documentrequests` | type, language, copies, status, history[] | student, history.by → User | `student + createdAt`; `status + createdAt` | my requests; admin queue |
| AbsenceJustification | `absencejustifications` | date, reason, proofFile, status | student, reviewedBy → User; course → Course | `student + createdAt`; `status + createdAt` | my proofs; admin list |
| Exam | `exams` | type, date, start, end | course → Course, room → Room | `date + start`; `room + date`; `course + date` | lists; room already taken?; a professor's exams |
| ExamSeat | `examseats` | seat | exam → Exam, student → User | unique `exam + student`; unique `exam + seat`; `student` | one seat each; my exams |
| News | `news` | title, category, date, summary, body | createdBy → User | `date + createdAt` | newest first |
| Notification | `notifications` | title, message, read, link | user → User | `user + createdAt` | the bell, every 30 s |

**Text index:** the Lost & Found search uses the text index on title and description (title counts 3 times more). It finds whole words; if nothing is found, the server tries again with a regular expression, so "backp" still finds "backpack".

## 6. Front end

### Folder tree (`frontend/src`, trimmed)

```
src/
  main.jsx              entry: loads CSS and the server's rules, then shows the app
  App.jsx               routes only, each page loaded on demand
  config/               navigation.js: every page, its icon and its allowed roles
  context/              AuthContext, NotificationContext
  hooks/                useLoad (loading, error, data), useUrlFilters
  utils/                dates.js
  services/             api.js (the only fetch) + auth, config, course, dashboard, agenda...
  styles/               global.css: colors, fonts, shared styles
  components/           shared UI: ProtectedRoute, ErrorState, ActionButton, PageNav, ConfirmModal...
    layout/             AppLayout, Sidebar, TopBar, TopBarSearch, BottomNav
  pages/                Login, Signup, Dashboard, Schedule, Profile, NotFound
    dashboard/          one dashboard per role + its cards and charts
  modules/              one folder per module: pages/ components/ services/
    lostfound/          Lost & Found board and admin dashboard
      pages/            LostFoundPage, ItemPage, AdminDashboardPage
      components/       ItemCard, ItemFormModal, ReturnItemModal, UsersTable...
      services/         lostFoundService.js
    bookings/           office hours and rooms
      pages/            OfficeHoursPage, ProfessorPage, RoomBookingPage
      components/       student/, professor/, rooms/
      services/         bookingService.js, roomService.js
    requests/           document requests and absences
      pages/            RequestsPage, RequestPage, AbsencesPage
      components/       requests/, absences/
      services/         requestService.js, absenceService.js
    progress/           calculator, degree, exams, professor's courses
      pages/            FinalCalculator, DegreeProgress, Exams, Exam, MyCourses
      components/       calculator/, degree/, exams/
      services/         calculator.js (pure math), progressService.js
    news/               campus news
```

### Routes (`App.jsx`, roles in `config/navigation.js`)

| Path | Page | Roles | Type |
| ---- | ---- | ----- | ---- |
| `/login` | LoginPage | public | static |
| `/signup` | SignupPage | public | static |
| `/` | DashboardPage | all | static |
| `/schedule` | SchedulePage | all | static |
| `/profile` | ProfilePage | all | static |
| `/news` | NewsPage | all | static |
| `/news/:id` | NewsItemPage | all | **dynamic** |
| `/lost-found` | LostFoundPage | all | static |
| `/lost-found/:id` | ItemPage | all | **dynamic** |
| `/rooms` | RoomBookingPage | all | static |
| `/exams` | ExamsPage | all (one view per role) | static |
| `/exams/:id` | ExamPage | all | **dynamic** |
| `/office-hours` | OfficeHoursPage | student, professor | static |
| `/professors/:id` | ProfessorPage | all | **dynamic** |
| `/requests` | RequestsPage | student, admin | static |
| `/requests/:id` | RequestPage | student, admin | **dynamic** |
| `/absences` | AbsencesPage | student, admin | static |
| `/calculator` | FinalCalculatorPage | student | static |
| `/progress` | DegreeProgressPage | student | static |
| `/my-courses` | MyCoursesPage | professor | static |
| `/admin` | AdminDashboardPage | admin | static |
| `*` | NotFoundPage | logged in | catch-all |

The 5 dynamic pages read the id with `useParams()`. Their address can be refreshed or shared, and a notification opens the exact record. Having the right role is not enough: the server also checks that the record is yours (a student can't open another student's request).

### Protection and redirection
- While the saved session is being checked, `ProtectedRoute` shows a spinner.
- Not logged in: redirect to `/login`, then back to the page that was asked for.
- Logged in with the wrong role: redirect to the dashboard, with a toast that says who the page is for.
- Token expired while working: `api.js` receives a 401, clears the token, and the app shows `/login` with "Your session has expired. Please log in again."
- A logged-in user who opens `/login` or `/signup` is sent to `/`.
- The server checks the role again, so hiding a page is only for comfort.

### How pages talk to the API
`Page → module service → services/api.js → fetch('/api/...') → Vite proxy → Express on :5001`

- Pages never call `fetch`. A service does, through `api.get / post / put / patch / del`.
- `api.js` adds the JSON body (or `FormData` for files) and `Authorization: Bearer <token>`.
- An error status becomes a JavaScript `Error` carrying the server's message.
- Pages load with the hook `useLoad`: spinner, then data, or the message with a "Try again" button.
- Filters and page numbers are kept in the address, so Back and refresh give the same list.
- The token is the only item kept in `localStorage`.

### Contexts

| Context | Gives | Why |
| ------- | ----- | --- |
| `AuthContext` (`useAuth`) | user, loading, sessionExpired, login, signup, updateProfile, logout, hasRole | many components at different levels need the user, without passing props down |
| `NotificationContext` (`useNotifications`) | toasts, notifications, unread count | any page can show a toast; one single 30-second timer feeds the bell |

## 7. Back end

### Folder tree (`backend/`, trimmed)

```
backend/
  server.js             starts Express, connects MongoDB, mounts the 18 route files
  config/               db.js (connection), rules.js (every rule of the app)
  routes/               18 files: URL → middleware → controller
  middleware/           auth, requireRole, upload, validate, errorHandler
  controllers/          18 files: the logic of each route
  models/               16 Mongoose schemas
  utils/                fields (validation rules), paginate, notify, grades, time, files...
  seed/                 seed.js: staff, rooms, courses, curriculum (no student)
  uploads/              Lost & Found photos, public (not in Git)
  proofs/               absence proofs, private (not in Git)
  .env.example          the variables to set
```

### Middleware chain

`cors → express.json → router → auth → requireRole → multer (files only) → validate → controller → model → JSON`

Unknown URL: `notFound` (404). Any thrown error: `errorHandler`, always last.

### Endpoints: 79 in total

40 GET, 12 POST, 3 PUT, 13 PATCH and 10 DELETE in the route files, plus `GET /api/health` in `server.js`.
"Owner" checks are made in the controller. No verb in a URL: a change of state is a `PATCH` on the resource.
Long lists are paginated: `?page=2&limit=10` → `{ items, page, pages, total }`.

#### Auth, config, users, dashboard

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

#### Module 1 — Lost & Found

| Method | URL | Who | What it does | Model |
| ------ | --- | --- | ------------ | ----- |
| GET | `/api/lost-items` | logged in | page of items `?type&category&place&search&mine&page` | LostItem |
| POST | `/api/lost-items` | logged in | post an item (**multipart**, optional `photo`, image ≤ 5 MB) | LostItem |
| GET | `/api/lost-items/:id` | logged in | one item with its people | LostItem |
| PATCH | `/api/lost-items/:id` | owner | while open: edit (multipart), or `{ status: 'returned', finder / returnedTo }` (an email links the user and notifies them) | LostItem, Notification |
| DELETE | `/api/lost-items/:id` | owner or admin | delete (admin delete notifies the poster) | LostItem |

#### Module 2 — Bookings (office hours and rooms)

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

#### Module 3 — Requests and absences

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

#### Module 4 — Academic progress, exams, news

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

Lost & Found photos are public files at `GET /uploads/<file>`. Absence proofs are not: only `GET /api/justifications/:id/proof` sends them, to their student or an admin.

### Errors and validation
- Every error answers the same shape: `{ "message": "..." }`.
- Controllers stop with `throw httpError(status, message)`; Express 5 sends it to `errorHandler.js`.
- 400 invalid data, 401 not logged in, 403 wrong role or owner, 404 not found, 409 the current state forbids it (already booked, already processed), 500 unexpected (logged; the browser gets a generic message).
- The handler also translates Mongoose validation errors, bad ids, duplicate keys (code 11000), invalid JSON and multer errors.
- Every body goes through `validate(rules)` before the controller: required fields, types, lengths, dates that really exist. Unknown fields are dropped, and a missing body is a 400.
- Validation happens on both sides: React form (one message per field), then `validate`, then the controller (business rules), then the Mongoose schema.

### Environment variables (`backend/.env`, names only)
`MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PORT`, `CLIENT_URL`, `SEED_ADMIN_PASSWORD`, `SEED_PROFESSOR_PASSWORD`

## 8. One request, end to end: a student books a room

| # | Layer | File and lines | What happens |
| - | ----- | -------------- | ------------ |
| 1 | React: click | `frontend/src/modules/bookings/components/rooms/RoomCard.jsx:55` | a free hour calls `onBook(room, hour)`, which opens the modal |
| 2 | React: form | `.../components/rooms/BookRoomModal.jsx:21-37` | checks purpose and people, then calls `onBook({ purpose, people })` |
| 3 | React: page | `.../bookings/pages/RoomBookingPage.jsx:75-84` | `handleBook` calls the service |
| 4 | Service | `.../bookings/services/roomService.js:107-110` | `api.post('/room-reservations', data)` |
| 5 | Fetch | `frontend/src/services/api.js:47-98` | adds `/api`, the JSON body and the token |
| 6 | Proxy | `frontend/vite.config.js` | forwards `/api` to `http://localhost:5001` (development) |
| 7 | Mount | `backend/server.js:66` | `/api/room-reservations` → its router |
| 8 | Route | `backend/routes/roomReservationRoutes.js:11 and 30` | `router.use(auth)`, then `router.post('/', validate(bookingRules), c.bookRoom)` |
| 9 | Auth | `backend/middleware/auth.js:11-38` | checks the JWT and loads `req.user` |
| 10 | Role | — | no `requireRole` here: all three roles may book. On line 29 of the route file, the list of all reservations has `requireRole('admin')` |
| 11 | Validate | `backend/middleware/validate.js:13-18` | purpose present, people a whole number, date a real day; otherwise 400 |
| 12 | Controller | `backend/controllers/roomController.js:131-159` | checks the room, capacity, hour and past time, then double booking |
| 13 | Model | `backend/models/RoomReservation.js:7-26` | schema validation and the unique index |
| 14 | Collection | `roomreservations` | the document is inserted |
| 15 | UI update | `RoomBookingPage.jsx:79-83` and `60-64` | toast, modal closes, `reloadAll()` fetches the schedule again; the hour shows "Yours" |

**Request**

```http
POST /api/room-reservations
Content-Type: application/json
Authorization: Bearer <token>

{ "roomId": "aaaaaaaaaaaaaaaaaaaaaaa1", "date": "2026-12-16", "start": "10:00",
  "purpose": "Web project team meeting", "people": 4 }
```

**Double-booking check, in two steps**
1. `RoomReservation.exists({ room, date, start, status: 'booked' })` → 409 "Sorry, this room was just booked for this hour."
2. If two requests arrive at the same instant, the partial unique index refuses the second insert (code 11000), which also becomes a 409.

**Saved document** (fake ids)

```json
{
  "_id": "ccccccccccccccccccccccc3",
  "room": "aaaaaaaaaaaaaaaaaaaaaaa1",
  "user": "bbbbbbbbbbbbbbbbbbbbbbb2",
  "date": "2026-12-16",
  "start": "10:00",
  "end": "11:00",
  "purpose": "Web project team meeting",
  "people": 4,
  "status": "booked",
  "cancelledBy": null,
  "createdAt": "2026-12-15T16:20:00.000Z",
  "updatedAt": "2026-12-15T16:20:00.000Z",
  "__v": 0
}
```

**Response:** `201 Created` with `{ "reservation": { ... } }`. Same data, with `id` instead of `_id`, no `__v`, and `room` replaced by `{ "id", "name": "Lab 1", "building": "Building A", "capacity": 30 }` thanks to `populate()`.

Pictures: `18-room-booking-form.png` (before), `09-room-booking.png` (schedule).

## 9. Code snippets

Copied exactly from the files, with their line numbers. Some long functions are shown as excerpts.

### JWT auth middleware

`backend/middleware/auth.js`, lines 20–38

```js
  // jwt.verify() checks the signature (made with our JWT_SECRET) and the expiry date.
  // It throws if the token was changed, signed with another secret, or is expired.
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired. Please log in again.' });
  }

  // The token contains the user id. We read the user again from MongoDB,
  // so a deleted account (or a changed role) is taken into account right away.
  const user = await User.findById(payload.id);
  if (!user) {
    return res.status(401).json({ message: 'This account no longer exists.' });
  }

  req.user = user; // available in the next middleware / controller
  next();
}
```

### requireRole middleware

`backend/middleware/requireRole.js`, lines 6–17

```js
function requireRole(...roles) {
  // requireRole(...) returns the real middleware, which remembers "roles".
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      // 403 = we know who you are, but you are not allowed to do this.
      return res.status(403).json({ message: 'You are not allowed to do this.' });
    }
    next();
  };
}

module.exports = requireRole;
```

### validate middleware

`backend/middleware/validate.js`, lines 13–20

```js
function validate(rules) {
  return (req, res, next) => {
    req.body = checkFields(req.body, rules); // throws httpError(400): Express sends it to errorHandler
    next();
  };
}

module.exports = validate;
```

### Mongoose model: RoomReservation

`backend/models/RoomReservation.js`, lines 7–26

```js
const roomReservationSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who reserved it
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    start: { type: String, required: true }, // the hour: '10:00'
    end: { type: String, required: true }, // start + 1 hour: '11:00'
    purpose: { type: String, required: [true, 'Please give the purpose of the reservation.'], trim: true, maxlength: 200 },
    people: { type: Number, required: true, min: 1 }, // checked against the room capacity
    status: { type: String, enum: ['booked', 'cancelled'], default: 'booked' },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON }
);

// No double booking: one "booked" reservation per room + date + hour (same idea as office hours).
roomReservationSchema.index(
  { room: 1, date: 1, start: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);
```

### Controller: end of bookRoom (no double booking)

`backend/controllers/roomController.js`, lines 140–159

```js
  const taken = await RoomReservation.exists({ room: room._id, date, start, status: 'booked' });
  if (taken) throw httpError(409, 'Sorry, this room was just booked for this hour.');

  let reservation;
  try {
    reservation = await RoomReservation.create({
      room: room._id,
      user: req.user._id,
      date,
      start,
      end: addMinutes(start, OPENING.slotMinutes),
      purpose,
      people,
    });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'Sorry, this room was just booked for this hour.');
    throw error;
  }
  res.status(201).json({ reservation: await reservation.populate('room', 'name building capacity') });
}
```

### Pagination

`backend/utils/paginate.js`, lines 19–33

```js
async function paginate(req, Model, filter, build) {
  const limit = Math.min(toPositive(req.query.limit, DEFAULT_LIMIT), MAX_LIMIT);

  const total = await Model.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / limit)); // 43 items, 10 per page -> 5 pages
  // Page 7 of 5 (the last item of the last page was just deleted): show the last page.
  const page = Math.min(toPositive(req.query.page, 1), pages);

  // skip() jumps over the previous pages, limit() takes one page.
  const items = await build(Model.find(filter))
    .skip((page - 1) * limit)
    .limit(limit);

  return { items, page, pages, total };
}
```

### Fetch helper (inside send())

`frontend/src/services/api.js`, lines 59–75

```js
  // Logged in? Prove it to the server with the token.
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
  } catch {
    // fetch() itself fails only when the server can't be reached at all.
    throw new Error('Cannot reach the server. Is the API running (npm run dev)?');
  }
```

`frontend/src/services/api.js`, lines 83–95

```js
    // 401 although we sent a token = the token is expired (or the account was deleted).
    // Forget it and tell the app, which goes to /login with "Your session has expired".
    // /auth/login is excluded: there, 401 means "wrong password", not an expired session.
    // getToken() === token: several requests can fail together, only the first one acts.
    if (response.status === 401 && token && path !== '/auth/login' && getToken() === token) {
      clearToken();
      onSessionExpired();
    }

    const error = new Error(data.message || `Request failed (${response.status}).`);
    error.status = response.status; // e.g. 401 -> the caller knows the token is bad
    throw error;
  }
```

### ProtectedRoute

`frontend/src/components/ProtectedRoute.jsx`, lines 26–46

```jsx
function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, hasRole } = useAuth();
  const location = useLocation();

  // Still checking for a saved session: wait instead of redirecting.
  if (loading) {
    return <LoadingSpinner fullPage />;
  }

  if (!user) {
    // state travels with the navigation (not in the URL): LoginPage reads it after the login
    // to come back to this page instead of always landing on the dashboard.
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !hasRole(...allowedRoles)) {
    return <WrongRole allowedRoles={allowedRoles} />;
  }

  return children;
}
```

### useLoad hook

`frontend/src/hooks/useLoad.js`, lines 15–44

```js
export function useLoad(load) {
  const [data, setData] = useState(null); // null = not loaded yet
  const [error, setError] = useState(null); // the Error thrown by the service (message + status)
  const [attempt, setAttempt] = useState(0); // +1 = load again

  useEffect(() => {
    // If the page is closed or the filter changes before the answer arrives, this answer is
    // too old: "outdated" tells us to ignore it.
    let outdated = false;
    load()
      .then((result) => {
        if (outdated) return;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (!outdated) setError(err);
      });
    return () => {
      outdated = true;
    };
  }, [load, attempt]);

  const reload = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  return { data, error, reload };
}
```

### Final exam formula

`frontend/src/modules/progress/services/calculator.js`, lines 75–87

```js
export function getRequiredFinalScore(course, targetScore) {
  const final = getFinalComponent(course);
  const finalWeight = final.weight / 100; // 40% -> 0.40

  // Step 1: points already earned from the other components.
  const earned = getEarnedPoints(course);

  // Step 2: the formula. needed = (target − earned) ÷ final weight
  const exactNeeded = (targetScore - earned) / finalWeight;

  // Step 3: round UP to 1 decimal, so "at least X" is always enough.
  // (We first round to 2 decimals to remove tiny computer errors like 36.50000000001.)
  const needed = Math.ceil(Math.round(exactNeeded * 100) / 10) / 10;
```

`frontend/src/modules/progress/services/calculator.js`, lines 94–98

```js
  // Step 4: which of the 3 cases?
  if (needed <= 0) return { ...result, status: 'reached', needed: 0 };
  if (needed > 100) return { ...result, status: 'impossible' };
  return { ...result, status: 'possible' };
}
```

## 10. Numbers

| What | Count |
| ---- | ----- |
| Mongoose models / collections | 16 |
| API endpoints | 79 (78 in the route files + `/api/health`) |
| MongoDB indexes | 30 besides `_id`, 10 of them unique |
| Controllers / route files | 18 / 18 |
| React pages | 22, including the 404 page |
| Other React components | 89 files |
| Front-end routes | 22: 2 public, 19 protected (5 of them dynamic), 1 catch-all |
| Commits on `main` | 23, including 2 merges |
| Contributors | TODO: Git shows one machine name, "MacBook" (commits under 2 addresses), so it cannot tell the members apart |
| Front-end code (`frontend/src`) | 12,191 lines of JS/JSX + 4,053 lines of CSS |
| Back-end code (`backend/`) | 4,414 lines of JS |
| Total | 20,658 lines |

Lines include comments and blank lines, and exclude `node_modules`, configuration, documentation and lock files.

## 11. Rubric status

From `docs/RUBRIC_CHECK.md`. The first audit (15 December 2026) gave 2 ✅ and 11 ⚠️. After the fixes: **13 ✅**.

| # | Point | Status | What to show |
| - | ----- | ------ | ------------ |
| 1 | React Router | ✅ | 5 dynamic routes; wrong role sent back to the dashboard |
| 2 | RESTful API | ✅ | 79 endpoints, no verb in the URLs, precise status codes |
| 3 | Data fetching | ✅ | server-side pagination and filters, no duplicate request |
| 4 | Database schema | ✅ | 16 models, references, an index for each frequent query, a text index |
| 5 | CRUD | ✅ | create, read, edit and delete for every core resource |
| 6 | JWT authentication | ✅ | automatic logout when the token expires |
| 7 | Role-based access | ✅ | checked in the pages and on the server; absence proofs are private |
| 8 | Modular code, naming | ✅ | one folder per module; pages → services → API |
| 9 | Errors and validation | ✅ | every body validated; "Try again" on every page |
| 10 | Performance | ✅ | pages loaded on demand, indexes, one query instead of one per exam |
| 11 | UI feedback | ✅ | loading, empty, error and success states |
| 12 | Best practices | ✅ | secrets and staff passwords in `.env`, shared helpers, lint clean |
| 13 | Innovative features | ✅ | final calculator, automatic seating, calculated slots, absence alerts |

## 12. Design

**Art direction: "Campus registry".** A calm printed university document, like a timetable or a transcript, not a startup dashboard.

| Use | Hex |
| --- | --- |
| Page background, warm paper | `#f7f6f2` |
| Cards | `#ffffff` |
| Sunken areas, table heads | `#efede7` |
| Thin lines | `#dedbd3` |
| Ink, main text | `#1c1b18` |
| Secondary text | `#514e47` |
| **Accent, MedTech blue** | `#155e8a` |
| Accent, hover | `#0e4466` |
| Accent, very light | `#e8eff4` |
| Accent, medium (charts only) | `#5f8fb0` |
| Lime (logo mark only) | `#8db83a` |
| Success: text / soft / solid | `#3d560c` / `#eef3e3` / `#5c8a1a` |
| Warning: text / soft / solid | `#7a3804` / `#fbf1e1` / `#b0731a` |
| Danger: text / soft / solid | `#b42318` / `#fbece9` / `#d0402f` |

- **Titles and big figures:** Newsreader (serif), weights 400, 500, 600. Fallback: Georgia.
- **Everything else:** Hanken Grotesk (sans), weights 400, 500, 600. Fallback: system sans.
- Both fonts are free (OFL) and stored in `frontend/public/fonts/`.

**Rules for matching slides:** paper background, white cards with 1 px lines and no shadow, 12 px corners (8 px for buttons), one accent color, sentence case, status shown as a colored dot plus a dark word, big figures under a thin dark rule.

## 13. Demo plan

From `docs/DEMO_SCRIPT.md`: 10 minutes, 4 parts, starting from a database that holds only the seed.

**Accounts**

| Role | Email | Password |
| ---- | ----- | -------- |
| Admin | `admin@medtech.tn` | `SEED_ADMIN_PASSWORD` in `backend/.env` |
| Professor | `sami.benali@medtech.tn` | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| Professor | `leila.mansour@medtech.tn` | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| Professor | `karim.haddad@medtech.tn` | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| Student, created live | `yasmine.trabelsi@medtech.tn` | `Student@2026` |

**Before:** reset the database and the uploads, run `npm run seed` then `npm run dev`, open three browser windows (student, admin, professor) and Compass on `smu_journey_plus`. Compass then shows 4 users, 6 rooms, 6 courses, 34 program courses.

| Part | Time | Presenter | Action in the app | Show in Compass (click Refresh) |
| ---- | ---- | --------- | ----------------- | ------------------------------- |
| 1 | 0:00 | TODO | say the 3 layers in 30 seconds | the seed collections |
| 1 | 0:30 | TODO | Yasmine signs up | `users`: role `student`, `passwordHash`; `enrollments`: 6 documents |
| 1 | 1:30 | TODO | posts a found wallet with a photo | `lostitems`: `photoUrl`, `postedBy` |
| 2 | 2:30 | TODO | books Lab 1 at 10:00 | `roomreservations`: copy `room`, then find it in `rooms` |
| 2 | 3:30 | TODO | the professor adds Monday 10:00–12:00 | `availabilities`: only the weekly row, no slots |
| 2 | 4:15 | TODO | Yasmine books a Monday slot | `officehourbookings` and the professor's `notifications` |
| 3 | 5:00 | TODO | Yasmine requests a transcript | `documentrequests`: `pending`, one history line |
| 3 | 5:45 | TODO | the admin rejects it with a reason | same `_id`, now `rejected`, two history lines |
| 3 | 6:45 | TODO | Yasmine opens the bell | `notifications`: "Request rejected" |
| 4 | 7:30 | TODO | the professor enters Labs 80, Midterm 62 and one absence | `enrollments`: `scores`, `absences: 1` |
| 4 | 8:30 | TODO | the admin creates the CS324 final and assigns seats | `exams`; `examseats`: seat `01` |
| 4 | 9:15 | TODO | Yasmine opens Exams, then Final calculator | average 68.8; needs 58.4 to pass, 75 for full credit |

Part times come from the script; the times inside a part are estimates. The script also has a "Plan B" table for common problems.

**If the jury asks for more:** type `/admin` as a student (sent back to the dashboard), show the automatic logout with `JWT_EXPIRES_IN=1m`, delete a room that is booked (refused), or open the Indexes tab of `lostitems` in Compass. The script has the steps.

The two bugs listed in the first version of this brief ("Other: undefined" and the graduation date decades ahead) are fixed.

## 14. Conclusion material

The technical facts come from the code, the Git history and the docs. The team should rewrite the "learned" list in its own words.

### What we learned
- Separating page, service, API, controller and model makes each change easy to locate
- The server must check everything again: role, owner, rules and data
- MongoDB can guarantee a rule by itself, with a partial unique index
- A good API names things, not actions: the method says what to do
- Loading, empty and error states are part of a page, not extras
- Putting every rule in one file (`config/rules.js`) keeps both sides in agreement
- Accessibility is part of design: contrast, focus, labels, 44 px targets

### Difficulties and solutions

| Difficulty | Solution |
| ---------- | -------- |
| The first version kept its data in the browser | moved to Express and MongoDB in 4 steps; only the token stays in `localStorage` |
| Two people booking the same slot at once | friendly check + partial unique index; the commit notes report 10 simultaneous requests giving exactly 1 reservation |
| A student with 0 credits froze the degree page (division by zero) | default pace of 30 credits per semester |
| macOS uses port 5000 for AirPlay | API on 5001, with a Vite proxy |
| Ungraded courses showed "can't pass" | a "No grade yet" state |
| Rules copied in several places | `GET /api/config` sends them to the browser before the app starts |
| A medical certificate could be opened by anyone with the link | private folder, served by a protected route to its student or an admin |
| An expired token left a broken page | `api.js` catches the 401 and the app goes back to login |
| The text index only finds whole words | second search with a regular expression when nothing is found |
| The interface looked generic | "Campus registry" redesign, with an accessibility check |

### Limits
- Notifications are polled every 30 seconds, not pushed
- The letter-grade scale is temporary, waiting for MedTech's official table
- The graduation date is an estimate: new accounts start at 0 credits, so the app counts 30 credits per semester until it knows enough of the student's own pace
- The token is kept in `localStorage`, where an injected script could read it
- Courses and the curriculum come from the seed; there is no page to edit them
- Runs locally: no deployment configuration in the repository
- Automated tests in the repository cover only the calculator (38 checks)

### Future work
- "Possible matches" between lost and found items
- Real-time notifications instead of one request every 30 seconds
- Online deployment, with the login in an `httpOnly` cookie
- Automated tests for the API
- Admin pages for courses and the curriculum

## 15. Likely questions

1. **Why MongoDB and not SQL?** Our data is JSON from end to end, and nested lists such as the request history fit inside one document. Mongoose still gives us schemas, references and unique indexes.
2. **How do you stop double booking?** First a check that gives a clear message, then a unique index on room + date + start while the status is "booked". If two requests race, MongoDB refuses the second one.
3. **What is in the JWT?** The user's id and role, signed with a secret, valid 7 days. It contains no password.
4. **Where is the token stored, and is that safe?** In `localStorage`. It is simple, but a script injected in the page could read it. An `httpOnly` cookie would be safer.
5. **Can a student call an admin URL with Postman?** They can send the request, but `requireRole('admin')` answers 403.
6. **Can someone sign up as an admin?** No. The server always writes the role `student`, whatever the request contains.
7. **How are passwords stored?** Only as a bcrypt hash with 10 rounds, and the hash is removed from every API answer.
8. **What is the difference between `ref` and `populate()`?** `ref` says which model an id points to. `populate()` fetches that document and puts it in place of the id.
9. **Why are the office-hour slots not stored?** They can be calculated from the weekly hours, days off and bookings. Storing them would create data to keep in sync.
10. **How does the calculator work?** Needed = (target − points already earned) ÷ weight of the final. We run it for 45 and for 50, and round up.
11. **Why use Context?** The user is needed in the menu, the top bar and most pages. Context avoids passing it through every component.
12. **What happens when the server returns an error?** `errorHandler` sends `{ message }`, `api.js` throws it, and the form shows it. If a page can't load, it shows the message with a "Try again" button.
13. **How does an upload work?** The form sends `FormData`, multer accepts one file up to 5 MB under a random name, and MongoDB stores only its address. Absence proofs go to a private folder that only a protected route can read.
14. **Is the data in the app fake?** The seed creates staff, rooms and courses only. Students, bookings, requests and grades are created through the app.
15. **What would you improve first?** Move the token to an `httpOnly` cookie, push notifications in real time, and write automated tests for the API.
16. **What is an index, and how did you choose yours?** A sorted list that lets MongoDB find documents without reading them all. We looked at the filter and the sort of each frequent query.
17. **Why `PATCH /requests/:id` and not `/requests/:id/cancel`?** In REST the URL names a thing and the method says the action. Cancelling is only a change of its status.

**Also prepare:** "Did you use AI?" The commits show `Co-Authored-By: Claude`, so agree on an honest answer and make sure each member can explain their module.

---

## Screenshot index

Desktop pictures are 1440×900; the phone view is 375×812. They show an isolated demo database filled through the API; the project's own database was not touched.

| File | Shows | Role |
| ---- | ----- | ---- |
| `01-login.png` | login | public |
| `02-signup.png` | student sign-up form | public |
| `03-student-dashboard.png` | next exam, absence alert, averages, degree ring | student |
| `04-professor-dashboard.png` | class averages, students to follow | professor |
| `05-admin-dashboard.png` | work waiting, requests by status | admin |
| `06-lost-found-list.png` | board with photos, filters and finders | student |
| `07-lost-found-item-details.png` | page of one item (`/lost-found/:id`) with finder and poster | student |
| `08-office-hours-booking.png` | page of a professor (`/professors/:id`) with the free 15-minute slots | student |
| `09-room-booking.png` | rooms and their hours | student |
| `10-requests-list.png` | requests with status steps | student |
| `11-admin-request-queue.png` | queue with actions | admin |
| `12-absences.png` | absences per course and justifications | student |
| `13-final-calculator.png` | MATH348: 69.6 to pass, 80.7 for full credit; what if 75 | student |
| `14-degree-progress.png` | credits and courses | student |
| `15-exams.png` | next exam, calendar, seats | student |
| `16-student-dashboard-phone.png` | dashboard at 375 px | student |
| `17-request-timeline.png` | page of one request (`/requests/:id`) with its history | student |
| `18-room-booking-form.png` | booking form | student |
| `19-lost-found-admin.png` | Lost & Found admin: stats, users, posts | admin |
| `20-professor-my-courses.png` | scores and absences entry | professor |
| `21-campus-news.png` | campus news | student |
| `22-manage-rooms.png` | rooms: add, edit, delete | admin |
| `23-profile.png` | profile and password | student |
| `24-session-expired.png` | login page after the token expired | public |
| `erd.png` | entity diagram | — |

- The demo API ran with its clock moved back for older actions, so the history covers 30 November to 15 December.
- People, news and events in the pictures are invented.
- Item photos are CC0 images from Wikimedia Commons: Wenger backpack, Metal Water Bottles, Onn 65W Laptop Charger, Photo of a key, Folded Umbrella, Pinut key fob.
