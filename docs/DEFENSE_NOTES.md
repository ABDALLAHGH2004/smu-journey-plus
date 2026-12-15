# SMU Journey+ — Defense notes

For each module: how it works, which React concepts are used and where, which models and endpoints it
uses. Then the questions the jury is likely to ask, with short answers.
For the full model and endpoint tables and 4 file-by-file traces, see [ARCHITECTURE.md](ARCHITECTURE.md).

Paths: front end files are under `frontend/src/`, back end files under `backend/`.

---

## 0. Shared base (everyone should know this)

**How it works.** `main.jsx` first loads the rules from the server (`GET /api/config` →
`services/config.js`), then renders `<App />` inside `AuthProvider` and `NotificationProvider`.
`App.jsx` declares the routes; every page except `/login` and `/signup` is wrapped in `ProtectedRoute`,
with the allowed roles read from `config/navigation.js`. Pages call **services**; services call
**`services/api.js`**, the only file that uses `fetch`. It adds `/api`, the JSON body (or a `FormData` for
files), the `Authorization: Bearer <token>` header, and turns error statuses into a thrown `Error` with the
server's message. If the server answers 401 although a token was sent, `api.js` forgets the token and tells
`AuthContext`, which shows `/login` with "Your session has expired".

Every page loads its data with the custom hook **`hooks/useLoad.js`**: spinner, then data, or `ErrorState` with a
"Try again" button. Each page's code is downloaded when it is first opened (`React.lazy` in `App.jsx`).

| React concept | Where |
| ------------- | ----- |
| Components and props | everywhere; e.g. `components/StatCard.jsx`, `components/StatusBadge.jsx` |
| Routing (React Router): `Routes`, `Route`, `Navigate`, nested layout with `Outlet`, `NavLink` | `App.jsx`, `components/layout/AppLayout.jsx`, `components/layout/Sidebar.jsx`, `BottomNav.jsx` |
| Protected routes / role-based rendering | `components/ProtectedRoute.jsx`, `config/navigation.js` (`rolesFor`) |
| Context API (`createContext`, `useContext`) + custom hooks | `context/AuthContext.jsx` (`useAuth`), `context/NotificationContext.jsx` (`useNotifications`) |
| `useEffect` on mount (restore the session) | `context/AuthContext.jsx` → `GET /api/auth/me` |
| `useEffect` + `setInterval` + cleanup (polling every 30 s) | `context/NotificationContext.jsx` |
| `useCallback` / `useMemo` to keep stable functions and values in a context | `context/AuthContext.jsx`, `context/NotificationContext.jsx` |
| Controlled forms + validation | `pages/SignupPage.jsx`, `pages/LoginPage.jsx` |
| Dynamic routes, `useParams` | `App.jsx` (`/requests/:id`…), `RequestPage.jsx`, `ItemPage.jsx`, `ExamPage.jsx`, `ProfessorPage.jsx`, `NewsItemPage.jsx` |
| Custom hooks | `hooks/useLoad.js` (loading / error / data), `hooks/useUrlFilters.js` (filters and page kept in the address, `useSearchParams`) |
| `lazy` + `Suspense`, error boundary (the one class component) | `App.jsx`, `components/layout/AppLayout.jsx`, `components/ErrorBoundary.jsx` |
| `useNavigate`, `useLocation` | `components/layout/TopBarSearch.jsx`, `components/layout/AppLayout.jsx` |

**Back end shared parts:** `server.js` (middleware order), `middleware/auth.js`, `middleware/requireRole.js`,
`middleware/validate.js` + `utils/fields.js` (check every body), `middleware/errorHandler.js`, `utils/paginate.js`,
`config/rules.js`, `utils/notify.js`.
**Models:** `User`, `Notification`. **Endpoints:** `/api/auth/*`, `/api/config`, `/api/notifications/*`,
`/api/users/*`, `/api/dashboard`, `/api/dashboard/badges`.

---

## Module 1 — Lost & Found + Admin dashboard (`modules/lostfound/`)

**How it works.** Any logged-in user posts a **lost** or **found** item (title, category, place, date,
optional photo). The list is filtered and cut into pages by the **server** (`?type&category&place&search&mine&page`); the search uses a
MongoDB **text index**. Each item has its own page (`/lost-found/:id`). The poster can
edit it while it's open, and mark it **returned** (giving a name or an `@medtech.tn` email: a known email links
the user and notifies them). The poster or an admin can delete it. The admin page shows stats (users per role,
open lost/found, returned this month, items per category), the users table (change role, delete user) and a
moderation table of all posts.

**Photos:** `ItemFormModal` keeps the `File` in state and shows a preview with `FileReader`;
`lostFoundService.toFormData()` sends it as `multipart/form-data`; on the server `uploadPhoto.single('photo')`
(multer) accepts images ≤ 5 MB, saves them under a random name in `backend/uploads/`, and the document stores
only `photoUrl`. A refused post or a deleted item also deletes the file (`utils/files.js`).

| React concept | Where |
| ------------- | ----- |
| `useUrlFilters`: the filters and the page number live in the address | `pages/LostFoundPage.jsx` |
| `useCallback([filters])` + `useLoad`: a new filter loads the list again | `pages/LostFoundPage.jsx`, `pages/ItemPage.jsx` (`[id]`) |
| `useEffect` + **debounce** (300 ms) with `setTimeout` and cleanup `clearTimeout` | `components/SearchField.jsx` (shared) |
| Dynamic route: `useParams` | `pages/ItemPage.jsx` |
| Lifting state up: the filters live in the page, `ItemFilters` only calls `onChange(name, value)` | `components/ItemFilters.jsx` |
| Controlled form, validation, radio buttons, conditional field ("Who found it?") | `components/ItemFormModal.jsx` |
| `useRef` (to clear the file input) + `FileReader` preview | `components/ItemFormModal.jsx` |
| Lists with `key`, conditional rendering (badge, "Found by", owner buttons) | `components/ItemCard.jsx` |
| `useMemo` (bars computed from the stats) | `components/CategoryBarChart.jsx` |
| Modals with React-Bootstrap | `ItemFormModal.jsx`, `ReturnItemModal.jsx`, `components/ConfirmModal.jsx` |

**Models:** `LostItem` (+ `User` for postedBy/foundBy/returnedTo, `Notification`).
**Endpoints:** `GET/POST /api/lost-items`, `GET/PATCH/DELETE /api/lost-items/:id` (returned =
`PATCH { status: 'returned' }`), `GET /api/admin/stats`, `GET /api/users`, `PATCH/DELETE /api/users/:id`.
**Server files:** `routes/lostItemRoutes.js`, `controllers/lostItemController.js`, `middleware/upload.js`,
`controllers/adminController.js`, `controllers/userController.js`.

---

## Module 2 — Bookings (`modules/bookings/`)

**Office hours.** A professor saves **weekly free hours** (e.g. Monday 10:00–12:00) and **days off**. The
server never stores slots: `GET /api/professors/:id/slots` **calculates** them (`utils/officeHours.js`,
`utils/time.js`): weekly rows split into 15-minute slots − days off − already booked − less than 2 hours away.
Rules from `config/rules.js`: book or cancel ≥ 2 h before, max 2 upcoming meetings per student per professor,
14 days ahead. Booking notifies the professor; the professor can cancel (with a reason) or mark done / no-show.
A partial **unique index** (professor, date, start where status = booked) stops double booking.

**Rooms.** 6 rooms (labs, club rooms, amphitheaters), open 08:00–18:00 in 1-hour slots. Any role can book one
hour: purpose, number of people ≤ capacity, not in the past. Same unique-index protection
(room, date, start while booked). The admin sees all reservations, can cancel one (the owner is notified)
and manages the rooms: add, edit, delete (refused while something is planned in the room).

| React concept | Where |
| ------------- | ----- |
| Role-based rendering (one route, two UIs) | `pages/OfficeHoursPage.jsx` (`isProfessor ? <ProfessorOfficeHours/> : <StudentOfficeHours/>`) |
| `useLoad` + `useCallback([date])`: loads again when the date changes | `pages/RoomBookingPage.jsx`, `pages/ProfessorPage.jsx` (`[id]`) |
| `useMemo` (filtered rooms / professors) | `pages/RoomBookingPage.jsx`, `components/student/ProfessorList.jsx` |
| Lazy initial state `useState(defaultBookingDay)` | `pages/RoomBookingPage.jsx` |
| Dynamic list of form rows (add / remove, `key`) | `components/professor/WeeklyHoursForm.jsx` |
| Parent → child callbacks (`onBook`, `onSave`) that may throw, error shown in the modal | `components/rooms/BookRoomModal.jsx`, `components/student/BookSlotModal.jsx` |
| Tabs (React-Bootstrap) | `RoomBookingPage.jsx`, `StudentOfficeHours.jsx`, `ProfessorOfficeHours.jsx` |

**Models:** `Room`, `RoomReservation`, `Availability`, `DayOff`, `OfficeHourBooking` (+ `User`, `Notification`).
**Endpoints:** `GET/POST /api/rooms`, `GET/PATCH/DELETE /api/rooms/:id`, `GET /api/rooms/availability`,
`POST/GET /api/room-reservations`, `GET /api/room-reservations/mine`, `GET/PATCH/DELETE /api/room-reservations/:id`,
`GET /api/professors`, `GET /api/professors/:id`, `GET /api/professors/:id/slots`, `POST /api/office-hours`,
`GET /api/office-hours/mine|meetings`, `GET/PATCH/DELETE /api/office-hours/:id`, `GET/PUT /api/office-hours/availability`,
`POST /api/office-hours/days-off`, `DELETE /api/office-hours/days-off/:date`.
**Server files:** `controllers/roomController.js`, `controllers/officeHoursController.js`,
`controllers/professorController.js`, `utils/officeHours.js`, `utils/time.js`.

---

## Module 3 — Requests & Absences (`modules/requests/`)

**Document requests.** A student asks for a document (transcript, certificates, internship agreement, other),
language, 1–3 copies, a comment; the admins are notified. The admin moves it through a **state machine**
defined once in `config/rules.js` (`REQUEST_TRANSITIONS`):
`pending → in_progress → ready → collected`, `pending / in_progress → rejected` (reason required),
`pending → cancelled` (student only). Every change pushes `{ status, date, note, by }` into the `history` array
and notifies the student. A pending request can still be edited by its student; a closed one can be deleted. The
front end shows only the allowed next actions (`getAdminActions`), but the
**server** re-checks the flow.

**Absences.** A professor records absences (Module 4 page). The student sees, per course, absences / max with
a warning level, and can **justify** one with a proof (image or PDF ≤ 5 MB, `uploadProof`). The admin approves
(→ that enrollment's `absences − 1`) or rejects with a reason; the student is notified. The proof is **private**: it
is saved in `backend/proofs/`, which no URL serves; `GET /api/justifications/:id/proof` sends it only to its student
or an admin.

| React concept | Where |
| ------------- | ----- |
| Role-based rendering | `pages/RequestsPage.jsx`, `pages/AbsencesPage.jsx` |
| Controlled form with a conditional field (`otherText` only when "Other") | `components/requests/RequestFormModal.jsx` |
| Derived UI from data (progress stepper from the status / history) | `components/requests/RequestProgress.jsx`, `RequestCard.jsx` |
| State that opens a modal (`action = { request, newStatus }`), required reason for reject | `components/requests/AdminRequestQueue.jsx`, `RequestActionModal.jsx` |
| Server-side filters (status, type, search, page) kept in the address with `useUrlFilters` | `components/requests/AdminRequestQueue.jsx`, `components/absences/AdminJustifications.jsx` |
| Dynamic route: `useParams` | `pages/RequestPage.jsx` |
| File upload: `useRef` (clear the file input) + `FormData` | `components/absences/JustifyAbsenceModal.jsx`, `services/absenceService.js` |
| `useCallback` + `useLoad` (load, reload after a change) | `StudentRequests.jsx`, `AdminRequestQueue.jsx`, `StudentAbsences.jsx`, `AdminJustifications.jsx` |
| A private file shown with a temporary `blob:` address | `services/api.js` (`getFile`), `components/absences/ProofButton.jsx`, `ProofImage.jsx` |

**Models:** `DocumentRequest` (with the embedded `history` array), `AbsenceJustification`, `Enrollment`
(absences), `Notification`.
**Endpoints:** `POST /api/requests`, `GET /api/requests/mine`, `GET /api/requests`,
`GET/PATCH/DELETE /api/requests/:id`, `POST /api/justifications`, `GET /api/justifications/mine`,
`GET /api/justifications`, `GET/PATCH/DELETE /api/justifications/:id`, `GET /api/justifications/:id/proof`.
**Server files:** `controllers/requestController.js`, `controllers/justificationController.js`,
`utils/notify.js`, `middleware/upload.js`, `config/rules.js`.

---

## Module 4 — Academic progress (`modules/progress/`)

**How it works.** At signup the student is enrolled in the 6 courses with empty scores (`utils/enroll.js`).
The professor's **My courses** page lists the students of each course they teach; they type scores (0–100 or
empty) and +/− absences; the student is notified. **Final calculator:** for a course, the weighted points
already earned and the score needed on the final to reach **45 (pass)** and **50 (full credit)**, plus "Aim
higher" (each letter grade) and "What if" (type a final score). **Degree progress:** credits done / 180 from the
curriculum (`ProgramCourse`). **Exams:** the admin creates an exam (course, type, date, time, room — 409 if the
room is busy) and clicks *Auto-assign seats* (by last name, 409 if the room is too small); the student sees a
calendar, the next exam with room, seat and a live countdown.

The grading rule lives in **one place**, `backend/config/rules.js` (`PASS_GRADE = 45`,
`FULL_CREDIT_GRADE = 50`, `GRADE_SCALE`); the browser receives it through `GET /api/config`
(`services/config.js`). The calculator math is pure functions in `modules/progress/services/calculator.js`
(tested by `services/checkCalculator.js`).

| React concept | Where |
| ------------- | ----- |
| `useEffect` + `setInterval` + **cleanup** (live countdown) | `components/Countdown.jsx` |
| `useRef` (scroll to the details panel without re-render) | `pages/FinalCalculatorPage.jsx` |
| `useMemo` (semesters grouping, calendar days, aims) | `pages/DegreeProgressPage.jsx`, `components/exams/ExamCalendar.jsx`, `components/calculator/AimHigher.jsx` |
| Controlled inputs in a table (one input per student × component) | `pages/MyCoursesPage.jsx` |
| Role → view map (`VIEWS[user.role]`) | `pages/ExamsPage.jsx` → `StudentExams`, `ProfessorExams`, `AdminExams` |
| Pure helper functions kept out of components | `services/calculator.js`, `services/progressService.js` |
| Derived state (no stored average: computed from scores and weights) | `components/calculator/GradeBreakdown.jsx`, `WhatIf.jsx` |

**Models:** `Course`, `Enrollment`, `ProgramCourse`, `Exam`, `ExamSeat` (+ `Room`, `User`, `Notification`).
**Endpoints:** `GET /api/enrollments/me`, `GET /api/courses`, `GET /api/program-courses`,
`GET /api/courses/teaching`, `PUT /api/enrollments/:id/scores`, `PATCH /api/enrollments/:id/absences`,
`GET /api/exams/mine|teaching`, `GET/POST /api/exams`, `GET/PATCH/DELETE /api/exams/:id`,
`GET/POST /api/exams/:id/seats`.
**Server files:** `controllers/enrollmentController.js`, `controllers/professorCourseController.js`,
`controllers/examController.js`, `utils/grades.js`, `utils/courseView.js`.

*(Campus news — `modules/news/` — is small: admin publishes with `POST /api/news` (all students notified),
edits (`PATCH`) and deletes (`DELETE /api/news/:id`); everyone reads `GET /api/news` and `/news/:id`; model `News`.)*

---

## Likely questions from the jury

**1. Which database stores a room booking, and in which collection?**
MongoDB, database `smu_journey_plus`, collection **`roomreservations`** (model `backend/models/RoomReservation.js`).
One document per booked hour: `room` (ObjectId → `rooms`), `user` (ObjectId → `users`), `date`, `start`, `end`,
`purpose`, `people`, `status`.

**2. Walk us through what happens when I click "Book".**
`BookRoomModal` validates → `RoomBookingPage.handleBook` → `roomService.bookRoom()` → `api.post('/room-reservations', …)`
→ Vite proxy → Express `routes/roomReservationRoutes.js` → `auth` middleware (JWT) → `validate` (fields) → `roomController.bookRoom`
(capacity, hours, not past, not taken) → `RoomReservation.create()` → MongoDB → `201 { reservation }` →
toast + `reloadAll()` re-fetches the schedule. (Full trace: ARCHITECTURE.md §5a.)

**3. How are passwords stored?**
Never in clear. `bcrypt.hash(password, 10)` at signup; only `passwordHash` is saved. Login uses
`bcrypt.compare()`. The `toJSON` of `models/User.js` deletes `passwordHash` from every API response.

**4. What is the JWT, what is inside, where is it kept?**
A signed token `{ id, role }` made with `jwt.sign(…, JWT_SECRET, { expiresIn })` (7 days, set by `JWT_EXPIRES_IN`) at login/signup.
The browser keeps it in `localStorage` (the **only** thing kept there) and sends it as
`Authorization: Bearer <token>`. `middleware/auth.js` verifies the signature and expiry and reloads the user.

**5. What stops a student from calling an admin endpoint with Postman?**
The server, not the UI. Admin routes have `requireRole('admin')` after `auth`; a student gets **403**
"You are not allowed to do this." Owner checks (only the poster edits an item, only the course's professor
grades) are in the controllers. Hidden buttons in React are just comfort.

**6. Could someone sign up as an admin?**
No. `authController.signup` always writes `role: 'student'`, whatever the body says. Staff come from the seed;
only an admin can change a role (`PATCH /api/users/:id`).

**7. How do you prevent two students from booking the same room hour at the same time?**
Two levels: a friendly check (`RoomReservation.exists(...)` → 409), and a **partial unique index** on
`{ room, date, start }` where `status: 'booked'`. If two inserts race, MongoDB rejects the second with error
11000, which we turn into 409. Same idea for office hours and exam seats.

**8. What is the difference between `ref` and `populate()`?**
`ref: 'Room'` in the schema says "this ObjectId points to the Room model". The document only stores the id.
`.populate('room', 'name building')` makes Mongoose run a second query and replace the id by the room's
fields in the answer.

**9. Why MongoDB and not MySQL?**
JSON from end to end (React ↔ Express ↔ MongoDB documents), nested data without join tables (`history`,
`scores`, `equipment`), flexible schema while we built the modules, and Mongoose still gives us validation,
references and unique indexes. It's the MERN stack we studied.

**10. Where is the uploaded photo stored?**
The **file** is on the server disk, `backend/uploads/<timestamp>-<random>.jpg` (multer, images only, ≤ 5 MB).
The extension is chosen by us from the file type, never the user's. Absence proofs go to `backend/proofs/`, which is private.
MongoDB stores only its URL in `lostitems.photoUrl`. Express serves it with `express.static` at `/uploads/...`.

**11. Why does the API run on port 5001?**
On macOS, port 5000 is taken by AirPlay Receiver. In development the React app (5173) calls `/api/...` and the
Vite proxy forwards it to 5001, so there is no CORS problem and no hard-coded address.

**12. Where do validation errors come from and how does the page show them?**
Twice: the React form validates for comfort; the server validates for real (`validate(rules)` on the route,
then the controller's business rules, then the Mongoose schema). Every server error goes to `middleware/errorHandler.js`,
which answers `{ message }` with 400/401/403/404/409. `api.js` throws `new Error(message)`; the component's
`catch` shows it in an `Alert` or a toast.

**13. Why `useEffect`? What is the dependency array?**
To run code after render that talks to the outside world (fetching data, timers). The array lists the values
the effect depends on: `[]` = once on mount, `[load, attempt]` = again whenever the function to load or the attempt number changes (`hooks/useLoad.js`).
Returning a function cleans up (e.g. `clearInterval` in `Countdown.jsx`, `clearTimeout` in `SearchField.jsx`).

**14. Why a Context for the user instead of passing props?**
Many components at different depths need the logged-in user (sidebar, top bar, every page, `ProtectedRoute`).
`AuthContext` gives it to all of them with `useAuth()` without "prop drilling". When `setUser` runs (login,
signup, logout), every consumer re-renders.

**15. Is there any fake data? What does the seed create?**
No fake activity. `npm run seed` creates only reference data a university already has: 1 admin, 3 professors,
6 rooms, 6 courses, 34 curriculum courses. Students, bookings, items, requests, grades, exams and news are all
created live in the app and saved in MongoDB. The browser keeps only the token.

**16. Why PATCH `/requests/:id` and not `/requests/:id/cancel`?**
In REST the URL names a thing and the HTTP method says the action. Cancelling only changes the `status` of the
request, so it is a PATCH with `{ status: 'cancelled' }`. One URL, and the server checks that the change is allowed.

**17. What is an index and how did you choose yours?**
A sorted list MongoDB keeps beside a collection, so it finds documents without reading them all. We looked at the
filter and the sort of each frequent query: "my requests, newest first" → `{ student: 1, createdAt: -1 }`. The Lost &
Found search uses a text index. The cost: each write also updates the indexes, so we only add the useful ones.

**18. How does the pagination work?**
The page asks `?page=2`. `utils/paginate.js` counts the documents, then uses `skip()` and `limit()` to read only 10 and
answers `{ items, page, pages, total }`. `PageNav.jsx` shows the buttons; the page number is in the address.

**19. What happens when the token expires while I use the app?**
The next request answers 401. `api.js` clears the token and calls the handler of `AuthContext`: the user becomes
`null`, `ProtectedRoute` shows `/login` with "Your session has expired". After login, they come back to the same page.
A wrong password is also a 401 but does not trigger this, because it comes from `/auth/login`.

**20. What does `validate` do that Mongoose doesn't?**
It runs before the controller, so a missing body or a number sent instead of a text gives a clear 400 instead of a
crash. It also drops every unknown field, so `role: 'admin'` sent in a profile edit is simply ignored.

**21. Why load the pages with `React.lazy`?**
The browser downloads the code of a page only when it is opened. The login page doesn't wait for the calculator.

**Bonus questions**

- *How is the "pass 45 / full credit 50" rule shared between server and client?* — One file,
  `backend/config/rules.js`; `GET /api/config` sends it; `frontend/src/services/config.js` fills the
  constants before the app renders (`main.jsx`).
- *What happens when a user is deleted?* — `DELETE /api/users/:id` (admin): their posts, notifications and
  hours are deleted, their upcoming bookings are cancelled and the other person is notified.
- *How does the student get notified?* — The controller calls `utils/notify.js` → a `notifications`
  document; `NotificationContext` polls `GET /api/notifications` every 30 seconds and shows the bell dot.
- *What does `express.json()` do?* — It reads the JSON body of the request into `req.body`. For files,
  multer does it instead (`req.file` + text fields in `req.body`).
