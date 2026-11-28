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

Open `backend/.env` and set **`JWT_SECRET`** to a long random string, e.g. the output of:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The other values can stay as they are: `MONGO_URI=mongodb://127.0.0.1:27017/smu_journey_plus`, `PORT=5001`.

## 3. Fill the reference data

```bash
npm run seed
```

Creates only what the university already has: 1 admin, 3 professors, 6 rooms, the 6 courses of the semester
and the 34 courses of the curriculum. **No students and no activity**: those are created in the app.
Running it again is safe (records are updated, never duplicated, students are never touched).

## 4. Run

```bash
npm run dev
```

Starts both apps: `[api]` Express on **:5001** and `[web]` React on **:5173**. Open
**http://localhost:5173**.

## 5. Accounts

| Role | Email | Password |
| ---- | ----- | -------- |
| admin | `admin@medtech.tn` | `Admin@2026` |
| professor | `sami.benali@medtech.tn` | `Prof@2026` |
| professor | `leila.mansour@medtech.tn` | `Prof@2026` |
| professor | `karim.haddad@medtech.tn` | `Prof@2026` |
| student | create one on **/signup** with an `@medtech.tn` email | 8+ characters |

A new student is enrolled automatically in the 6 courses (no grades, 0 absences).

## 6. Other commands (from the project folder)

| Command | What it does |
| ------- | ------------ |
| `npm run build` | production build of the React app (`frontend/dist`) |
| `npm run lint` | ESLint on the front end |
| `mongosh smu_journey_plus --eval 'db.dropDatabase()'` then `npm run seed` | start again from an empty database (as in the demo) |

## Troubleshooting

| Message | Fix |
| ------- | --- |
| `MongoDB connection failed` | MongoDB isn't running: `brew services start mongodb-community` (Windows: start the "MongoDB" service) |
| `JWT_SECRET is missing` / `MONGO_URI is missing` | `backend/.env` doesn't exist: copy `backend/.env.example` (step 2) |
| "Cannot reach the server" in the app | the API stopped: look at the `[api]` lines of `npm run dev` |
| `EADDRINUSE :5001` / `:5173` | another `npm run dev` is still running: stop it (Ctrl + C) |
