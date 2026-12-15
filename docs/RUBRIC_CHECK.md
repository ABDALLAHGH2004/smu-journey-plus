# SMU Journey+ — Rubric check

The 13 points of the grading rubric, with the file that proves each one.
Checked on 15 December 2026 on branch `main`, commit `492c63c`, after the fixes.

**Result: 13 ✅ out of 13.** The first audit (same day, commit `248da52`) gave 2 ✅ and 11 ⚠️.

| # | Point | Before | Now | What was added |
| - | ----- | ------ | --- | -------------- |
| 1 | React Router | ⚠️ | ✅ | 5 dynamic routes; wrong role sent to the dashboard with a message |
| 2 | RESTful API | ⚠️ | ✅ | no verb in the URLs, `GET /:id`, precise status codes |
| 3 | Data fetching | ⚠️ | ✅ | pagination and filters on the server, no duplicate request |
| 4 | Database schema | ⚠️ | ✅ | an index for each frequent query, a text index for the search |
| 5 | CRUD | ⚠️ | ✅ | edit and delete for every core resource, rooms managed by the admin |
| 6 | JWT | ⚠️ | ✅ | automatic logout when the token expires |
| 7 | Role-based access | ⚠️ | ✅ | absence proofs are private |
| 8 | Modular code, naming | ✅ | ✅ | the two naming fixes |
| 9 | Errors and validation | ⚠️ | ✅ | every body validated; "Try again" on every page |
| 10 | Performance | ⚠️ | ✅ | pages loaded on demand, one query instead of one per exam |
| 11 | UI feedback | ⚠️ | ✅ | a loading state on every action |
| 12 | Best practices | ⚠️ | ✅ | staff passwords in `.env`, CORS limited, no duplicated helper |
| 13 | Innovative features | ✅ | ✅ | – |

---

## 1. React Router — ✅

- 22 routes: 2 public, 19 protected, 1 "not found" page: `frontend/src/App.jsx`
- **Dynamic routes** read with `useParams()`: `/lost-found/:id`, `/requests/:id`, `/exams/:id`, `/professors/:id`, `/news/:id`
- Not logged in → `/login`, then back to the page that was asked for: `components/ProtectedRoute.jsx`, `pages/LoginPage.jsx`
- Wrong role → dashboard, with a toast that says who the page is for: `components/ProtectedRoute.jsx`
- Allowed roles of every page in one place: `config/navigation.js` (`rolesFor`)
- A notification about a request, an item or an exam opens that exact record

**Show it:** as a student, type `/admin` in the address.

## 2. RESTful API — ✅

- 79 endpoints, one route file and one controller per resource: `backend/routes/`, `backend/controllers/`
- The URL names a thing, the method says the action: cancelling is `PATCH /requests/:id` `{ "status": "cancelled" }`
- `GET /:id` for lost items, requests, justifications, bookings, reservations, exams, news, professors and rooms
- Codes 200, 201, 400, 401, 403, 404, 409, 500. 409 = correct request, but the current state forbids it
- Full table: [ARCHITECTURE.md, section 4](ARCHITECTURE.md#4-the-api-endpoints)

## 3. Data fetching — ✅

- `async/await` everywhere, one `fetch` wrapper: `frontend/src/services/api.js`
- **Pagination** on lost items, requests, justifications, users, reservations, exams and news:
  `backend/utils/paginate.js` → `{ items, page, pages, total }`, buttons in `components/PageNav.jsx`
- Filters and search run in MongoDB; they are kept in the address: `hooks/useUrlFilters.js`
- Search waits 300 ms after the last key: `components/SearchField.jsx`
- No duplicate request: the menu uses `GET /dashboard/badges`, the top search loads its lists only when it is clicked
- An answer that arrives too late is ignored: `hooks/useLoad.js`

## 4. Database schema — ✅

- 16 schemas with types, `required`, `enum`, `min`/`max`: `backend/models/`
- References loaded with `populate()`: 1-N (User → LostItem) and N-N (User ↔ Course through `Enrollment`,
  User ↔ Exam through `ExamSeat`)
- 30 indexes besides `_id`, at least one per collection: 10 unique, 1 text (Lost & Found search), the others follow
  the filter and the sort of a real query. List and reasons:
  [ARCHITECTURE.md, section 3](ARCHITECTURE.md#indexes)
- Double booking is impossible: partial unique index on room + date + start, only while `status` is `booked`

## 5. CRUD for every core resource — ✅

| Resource | Create | Read list / one | Update | Delete |
| -------- | ------ | --------------- | ------ | ------ |
| Lost items | ✅ | ✅ / ✅ | ✅ while open | ✅ poster or admin |
| Document requests | ✅ | ✅ / ✅ | ✅ student while pending, status by the admin | ✅ once closed |
| Absence justifications | ✅ | ✅ / ✅ | ✅ student while pending, decision by the admin | ✅ once rejected |
| Office-hour bookings | ✅ | ✅ / ✅ | ✅ | ✅ once closed |
| Room reservations | ✅ | ✅ / ✅ | ✅ | ✅ once cancelled or finished |
| Rooms | ✅ admin | ✅ / ✅ | ✅ admin | ✅ admin, if nothing is planned |
| Exams | ✅ admin | ✅ / ✅ | ✅ admin | ✅ admin |
| News | ✅ admin | ✅ / ✅ | ✅ admin | ✅ admin |
| Weekly hours, days off | ✅ | ✅ | ✅ weekly hours | ✅ |
| Users | ✅ signup | ✅ / ✅ own profile | ✅ own profile, role by the admin | ✅ admin |
| Courses, curriculum | seed | ✅ | – | – |

**Choices to explain**
- Courses and the curriculum are reference data from the seed: changing them would break enrollments and grades.
- Only closed records can be deleted, so nothing in progress disappears.
- An **approved** absence proof stays: without it, the same absence could be justified twice.

## 6. JWT authentication — ✅

- Signed token `{ id, role }`, passwords hashed with bcrypt: `controllers/authController.js`
- Signature and expiry checked on every protected request, user reloaded from MongoDB: `middleware/auth.js`
- **Expired token while the app is open** → token cleared → `/login` with "Your session has expired":
  `services/api.js` (`send`), `context/AuthContext.jsx`. A wrong password does not trigger it.
- Lifetime in `.env`: `JWT_EXPIRES_IN=7d`

**Show it:** set `JWT_EXPIRES_IN=1m`, restart the API, log in, wait one minute, click a page.

## 7. Role-based access control — ✅

- Front: `ProtectedRoute.jsx` on every route; menus filtered by role: `config/navigation.js`
- API: `middleware/requireRole.js` on the routes reserved to a role
- Ownership checked in the controllers: only the poster edits a post, only the course's professor grades
- **Absence proofs are private:** stored in `backend/proofs/`, sent only by `GET /justifications/:id/proof` to their
  student or an admin
- The server chooses the extension of an uploaded file, so an `.html` page can't pass as an image: `middleware/upload.js`
- Signup always creates a student, whatever the request contains

## 8. Modular code, consistent naming — ✅

- Back: `routes/` → `middleware/` → `controllers/` → `models/`, shared code in `utils/`, rules in `config/rules.js`
- Front: one folder per module (`lostfound`, `bookings`, `requests`, `progress`, `news`), each with pages,
  components and services; pages never call `fetch` themselves
- `camelCase` functions, `PascalCase` components and models, `UPPER_CASE` constants

## 9. Error handling and validation — ✅

- **`validate(rules)` on every POST, PATCH and PUT that has a body**: `middleware/validate.js`, `utils/fields.js`.
  It checks required fields, types and lengths, and drops unknown fields
- Impossible dates are refused (`2099-99-99`, 30 February): `utils/time.js` (`isRealDate`)
- A missing body answers 400 with a message, not 500
- One error handler, always `{ message }`: `middleware/errorHandler.js`
- Client: one message under each invalid field; **`ErrorState` with "Try again"** when a page can't load;
  `ErrorBoundary.jsx` if a component crashes
- Fixed: "Other: undefined" on the dashboard, and the graduation date decades ahead

## 10. Performance — ✅

- `React.lazy`: the code of a page is downloaded when it is first opened: `App.jsx`
- One `aggregate` for the seats of all the exams instead of one query per exam: `utils/seatCounts.js`
- Cancelling a whole day uses one `updateMany` and one `insertMany`: `officeHoursController.js`
- Indexes (point 4), pagination (point 3), `Promise.all` for independent queries: `dashboardController.js`
- Libraries in a separate file the browser can cache: `vite.config.js`

## 11. UI feedback — ✅

- Loading: `LoadingSpinner.jsx`. Nothing to show: `EmptyState.jsx`. Error: `ErrorState.jsx`. Success: toasts
- Every action button shows a spinner and can't be clicked twice: `ActionButton.jsx`, and the submit button of each form
- "Are you sure?" before every delete, cancellation of a record or change of role; the dialog waits for the server: `ConfirmModal.jsx`

## 12. Best practices — ✅

- `MONGO_URI`, `JWT_SECRET` and the staff passwords in `backend/.env`, never committed; format in `.env.example`
- CORS only accepts `CLIENT_URL`: `server.js`
- No duplicated helper: `utils/dates.js` and `services/userService.js` (front), `utils/text.js` and `utils/time.js` (back)
- The rules are written once (`config/rules.js`) and sent to the browser by `GET /config`
- A comment at the top of each file and on the difficult parts; lint and build are clean

## 13. Innovative features — ✅

- **Final exam calculator**: score needed to pass and to get full credit, what-if, courses at risk:
  `progress/services/calculator.js`
- **Graduation estimate** from the credits earned so far: `progressService.js`
- **Automatic exam seating** that checks the room capacity and notifies each student: `examController.js`
- **Free slots calculated** from weekly hours, days off and bookings, with no double booking even when two students
  click at the same time: `utils/officeHours.js`, `models/OfficeHourBooking.js`
- **Absence alerts** one absence before elimination: `utils/grades.js`
- **One agenda** that merges exams, meetings and rooms: `agendaService.js`
- Notifications refreshed every 30 seconds and a global search: `NotificationContext.jsx`, `TopBarSearch.jsx`

---

## Known limits (good to say before the jury asks)

- The token is kept in `localStorage`: simple, but an injected script could read it. An `httpOnly` cookie would be safer.
- Notifications are asked for every 30 seconds, not pushed in real time.
- The letter scale is temporary, waiting for MedTech's official table.
- The staff passwords of the first version are still visible in the old Git history: change them on **My profile**.
