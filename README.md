# SMU Journey+

MedTech campus services app: one login, three roles (**student**, **professor**, **admin**), four modules
(Lost & Found, Bookings, Requests & Absences, Academic Progress) plus campus news.

**Stack:** React (Vite) → Express (Node.js) → MongoDB (Mongoose). Every record created in the app is saved in
MongoDB; the browser keeps only the login token.

```
webproject/
  frontend/   React app (Vite)              http://localhost:5173   → frontend/README.md
  backend/    Express API + Mongoose models  http://localhost:5001   → backend/README.md
  docs/       architecture, demo script, defense notes
```

| Document | What's inside |
| -------- | ------------- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | the 3 layers (diagrams), every model and collection, every endpoint, 4 actions traced file by file, security |
| [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) | the 10-minute live demo (4 parts, exact clicks, what to show in MongoDB Compass) |
| [docs/DEFENSE_NOTES.md](docs/DEFENSE_NOTES.md) | per module: how it works, React concepts and files, models and endpoints + likely questions |
| [docs/RUBRIC_CHECK.md](docs/RUBRIC_CHECK.md) | the 13 points of the rubric, with the file that proves each one |
| [docs/presentation/](docs/presentation/PRESENTATION_BRIEF.md) | presentation brief, screenshots and entity diagram |

---

## 1. Requirements

- **Node.js 20 or newer** (`node -v`)
- **MongoDB Community Server** running locally on port 27017
- *(optional)* **MongoDB Compass** to look at the data

### Install MongoDB

**macOS (Homebrew):**

```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
brew services list          # mongodb-community → started
```

**Windows:** download *MongoDB Community Server* (MSI) from mongodb.com, keep **"Install MongoDB as a
Service"** checked, finish the installer (you can also tick *Install MongoDB Compass*). The service then starts
by itself with Windows.

**Check:** `mongosh` opens a MongoDB shell (type `exit` to leave), or connect Compass to
`mongodb://127.0.0.1:27017`.

## 2. Install the project

From the project folder:

```bash
npm run install:all                     # installs root + backend + frontend packages
cp backend/.env.example backend/.env    # Windows: copy backend\.env.example backend\.env
```

Open `backend/.env` and choose the two staff passwords, **`SEED_ADMIN_PASSWORD`** and
**`SEED_PROFESSOR_PASSWORD`** (8+ characters). Then set **`JWT_SECRET`** to a long random string, e.g. the output of:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The other values can stay as they are. `JWT_EXPIRES_IN=7d` is how long a login lasts.

**Already have a `backend/.env` from before?** Add the new lines of `.env.example`: `JWT_EXPIRES_IN`, `CLIENT_URL`,
`SEED_ADMIN_PASSWORD`, `SEED_PROFESSOR_PASSWORD`.

## 3. Fill the reference data

```bash
npm run seed
```

Creates only what the university already has: 1 admin, 3 professors, 6 rooms, the 6 courses of the semester
and the 34 courses of the curriculum. **No students and no activity**: those are created in the app.
Running it again is safe: nothing is duplicated, and what was changed in the app (a room, a password) is kept.

## 4. Run

```bash
npm run dev
```

Starts both apps: `[api]` Express on **:5001** and `[web]` React on **:5173**. Open
**http://localhost:5173**.

## 5. Accounts

| Role | Email | Password |
| ---- | ----- | -------- |
| admin | `admin@medtech.tn` | `SEED_ADMIN_PASSWORD` in `backend/.env` |
| professor | `sami.benali@medtech.tn` | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| professor | `leila.mansour@medtech.tn` | same |
| professor | `karim.haddad@medtech.tn` | same |
| student | create one on **/signup** with an `@medtech.tn` email | 8+ characters |

Everyone can change their own password on **My profile** (menu at the top right).
A new student is enrolled automatically in the 6 courses (no grades, 0 absences).

## 6. Other commands (from the project folder)

| Command | What it does |
| ------- | ------------ |
| `npm run build` | production build of the React app (`frontend/dist`) |
| `npm run lint` | oxlint on the front end |
| `mongosh smu_journey_plus --eval 'db.dropDatabase()'` then `npm run seed` | start again from an empty database (as in the demo) |

## What we researched

Subjects we had to read about beyond the basic React, Express and MongoDB setup, and where each one is used.

| Question | What we learned | Where we used it | Source |
| -------- | --------------- | ---------------- | ------ |
| How to stop two people booking the same hour at the same instant? | A check before saving is not enough: both can pass it. A **partial unique index** (only while `status = booked`) lets MongoDB refuse the second one | `models/RoomReservation.js`, `OfficeHourBooking.js` | [MongoDB: partial indexes](https://www.mongodb.com/docs/manual/core/index-partial/) |
| Which indexes does an app need? | Follow the query: the fields that filter first, then the field that sorts | `index(...)` at the end of each model | [MongoDB: ESR guideline](https://www.mongodb.com/docs/manual/tutorial/equality-sort-range-guideline/) |
| How to search inside texts? | A **text index** is fast but finds whole words only, so we fall back to a regular expression | `lostItemController.js` (`addSearch`) | [MongoDB: text indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-text/) |
| What to do when a JWT expires? | The server can't cancel a token, so it needs a lifetime, and the app must handle the 401 | `middleware/auth.js`, `services/api.js` | [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) |
| How to receive files safely? | Never trust the name or the extension sent by the user; keep private files outside the public folder | `middleware/upload.js`, `utils/files.js` | [OWASP: file upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), [multer](https://github.com/expressjs/multer) |
| How to show a private file, when `<img>` can't send a token? | Download it with `fetch` and create a temporary `blob:` address | `services/api.js` (`getFile`) | [MDN: createObjectURL](https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static) |
| 400 or 409? | 400 = the request is wrong; 409 = the request is fine but the current state forbids it | controllers, `utils/httpError.js` | [MDN: 409](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/409) |
| Who may call our API from a browser? | CORS: the server names the websites it accepts | `server.js`, `CLIENT_URL` | [MDN: CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) |
| How to make the first page load faster? | Download the code of a page only when it is opened | `App.jsx` | [React: lazy](https://react.dev/reference/react/lazy) |
| How to keep filters after a refresh or Back? | Put them in the address instead of the state | `hooks/useUrlFilters.js` | [React Router: useSearchParams](https://reactrouter.com/api/hooks/useSearchParams) |
| Which colors can everybody read? | WCAG asks for a contrast of 4.5:1 for normal text | `styles/global.css` | [W3C: contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |

## Troubleshooting

| Message | Fix |
| ------- | --- |
| `MongoDB connection failed` | MongoDB isn't running: `brew services start mongodb-community` (Windows: start the "MongoDB" service) |
| `JWT_SECRET is missing` / `MONGO_URI is missing` | `backend/.env` doesn't exist: copy `backend/.env.example` (step 2) |
| `SEED_ADMIN_PASSWORD or SEED_PROFESSOR_PASSWORD is missing` | add the two lines to `backend/.env` (step 2) |
| "Your session has expired" | normal after `JWT_EXPIRES_IN`: log in again, you come back to the same page |
| "Cannot reach the server" in the app | the API stopped: look at the `[api]` lines of `npm run dev` |
| `EADDRINUSE :5001` / `:5173` | another `npm run dev` is still running: stop it (Ctrl + C) |
