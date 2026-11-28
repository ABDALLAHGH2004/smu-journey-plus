# SMU Journey+ — 10-minute live demo

**Goal:** prove that every click goes **React → Express → MongoDB**. We start from a database that only
holds the seed (staff, rooms, courses), and after each action we switch to **MongoDB Compass** to show
the document that was just created.

| Part | Presenter | Module | Time |
| ---- | --------- | ------ | ---- |
| 1 | Teammate 1 | Architecture in 30 s + sign up + Lost & Found | 0:00 – 2:30 |
| 2 | Teammate 2 | Bookings: room + office hours | 2:30 – 5:00 |
| 3 | Teammate 3 | Requests: student asks, admin rejects | 5:00 – 7:30 |
| 4 | Teammate 4 | Academic progress: grades, absence, exam seat | 7:30 – 10:00 |

The exact click paths below were run end to end on a fresh database before the defense.

---

## Before the demo (10 minutes before, not timed)

**1. Reset to an empty database (seed only).** From `webproject/`:

```bash
mongosh smu_journey_plus --eval 'db.dropDatabase()'     # delete everything
find backend/uploads -type f ! -name .gitkeep -delete    # delete old uploaded photos
npm run seed                                             # staff, rooms, courses, curriculum
npm run dev                                              # API :5001 + React :5173
```

**2. Open MongoDB Compass** → *New connection* → `mongodb://127.0.0.1:27017` → *Connect* → open
database **`smu_journey_plus`**. Show the audience the collections: only `users` (4), `rooms` (6),
`courses` (6), `programcourses` (34) contain documents. Leave Compass on `users`.

**3. Open three browser windows** (each keeps its own login, so nobody has to log out during the demo):

| Window | Who | URL | Logged in? |
| ------ | --- | --- | ---------- |
| A — Chrome, normal window | the new **student** | http://localhost:5173/signup | not yet (signed up live) |
| B — Chrome, **incognito** window | **admin** `admin@medtech.tn` / `Admin@2026` | http://localhost:5173 | log in now |
| C — Safari (or another Chrome profile) | **professor** `sami.benali@medtech.tn` / `Prof@2026` | http://localhost:5173 | log in now |

(Logging in creates no document; the database stays "seed only".)

**4. Put a small photo (< 1 MB) on the Desktop**, e.g. `wallet.jpg`.

**5. Screen layout:** browser on the left two thirds, Compass on the right third. Zoom the browser to 110 %.

**In Compass:** after each action, click the collection on the left, then **Refresh** (↻ at the top right of
the documents list). To find one document, type a filter in the *Filter* bar and press **Find**.

---

## Part 1 — Teammate 1: architecture, sign up, Lost & Found (2:30)

**Say (30 s):**
> "SMU Journey+ has three layers. The React app runs in the browser. It never touches the database:
> it calls our Express API with fetch and JSON. Express checks who is calling with a JWT token and the
> role, then uses Mongoose models to save documents in MongoDB. Right now the database only holds the
> seed: four staff accounts, six rooms, six courses. No students. Let's create one."

**Sign up (1:00)** — window **A**, page `/signup`:

1. *First name* `Yasmine` · *Last name* `Trabelsi`
2. *MedTech email* `yasmine.trabelsi@medtech.tn`
3. *Program* **Software Engineering** · *Year* **3**
4. *Password* `Student@2026` · *Confirm password* `Student@2026`
5. Click **Create account** → toast "Welcome to SMU Journey+, Yasmine!" and the dashboard opens.

**Say:** "The form sent `POST /api/auth/signup`. The server hashed the password with bcrypt, saved the
user and enrolled her in the six courses."

**Compass:** `users` → Refresh → filter `{ email: "yasmine.trabelsi@medtech.tn" }` → Find.
Point at: `role: 'student'` (the server decides, not the form), `passwordHash: '$2b$10$…'` (*"we never store
the password itself"*), `createdAt`. Then open `enrollments` → Refresh: **6 documents**, each with
`student: ObjectId(…)` = Yasmine's `_id`, every score `null`, `absences: 0`.

**Lost & Found (1:00)** — window **A**:

1. Sidebar **Lost & Found** → **Post an item**.
2. *I…* **found something** · *Who found it?* **I found it** (default).
3. *Title* `Black leather wallet` · *Description* `Found under a table, no cash inside.`
4. *Category* **Other** · *Place* **Library** · *Date* today (default).
5. *Photo* → choose `wallet.jpg` from the Desktop (the preview appears).
6. Click **Post item** → toast "Item posted!", the card appears with the photo.

**Say:** "Because there is a file, the service sends a FormData form, not JSON. On the server, multer accepts
only images up to 1 MB and saves the file under a random name in `backend/uploads`."

**Compass:** `lostitems` → Refresh → the new document: `type: 'found'`,
`photoUrl: '/uploads/17…-….jpg'`, `postedBy: ObjectId(…)` (= Yasmine). *"MongoDB stores the URL of the
photo; the image itself is a file on the server."*

---

## Part 2 — Teammate 2: Bookings (2:30)

**Book a room (1:00)** — window **A** (student):

1. Sidebar **Room booking** → tab **Book a room**. The page shows the next bookable weekday.
2. On the **Lab 1** card click the hour **10:00 Free**.
3. *Purpose* `Web project team meeting` · *Number of people* `4` → **Book**.
4. Toast "Lab 1 booked: … at 10:00." The hour now shows **Yours**; tab **My reservations (1)**.

**Say:** "`POST /api/room-reservations`. The server checks the capacity, the opening hours 8 to 18,
that the hour is not past, and that nobody has it. A unique index on room + date + hour makes double
booking impossible, even if two students click at the same moment."

**Compass:** `roomreservations` → Refresh → `room: ObjectId(…)`, `user: ObjectId(…)`, `date`,
`start: '10:00'`, `end: '11:00'`, `people: 4`, `status: 'booked'`.
**Show the references:** copy the `room` ObjectId → open `rooms` → filter `{ _id: ObjectId("…paste…") }`
→ Find → it's **Lab 1**. *"A reservation doesn't copy the room, it points to it. Mongoose's `populate()`
follows that link when the API answers."*

*(Optional, 10 s: click 10:00 on Lab 1 again in window B → "Taken" — the slot is not clickable.)*

**Office hours (1:30)**:

1. Window **C** (professor): sidebar **Office hours** → tab **Weekly hours** → **Add hours** →
   *Day* **Monday**, **10:00** to **12:00** → **Save** → toast "Office hours saved."
2. **Compass:** `availabilities` → Refresh → `professor: ObjectId(…)`, `dayOfWeek: 1`, `start: '10:00'`,
   `end: '12:00'`, `slotMinutes: 15`. *"We store only the weekly hours. The 15-minute slots are calculated
   by the server, they are never stored."*
3. Window **A** (student): sidebar **Office hours** → tab **Book** → click **Dr. Sami Ben Ali** → click a
   slot on Monday (e.g. **10:00**) → *Course* pick a course → **Book** → toast "Booked: Mon … at 10:00."
4. **Compass:** `officehourbookings` → Refresh → `student`, `professor`, `date`, `start: '10:00'`,
   `end: '10:15'`, `status: 'booked'`. Also `notifications` → the professor got "New booking".

---

## Part 3 — Teammate 3: Requests (2:30)

**The student asks (45 s)** — window **A**:

1. Sidebar **Requests** → **New request**.
2. *Document* **Transcript** · *Language* **English** · *Copies* `2` ·
   *Comment* `For an exchange application` → **Send request** → toast "Request sent!"

**Compass:** `documentrequests` → Refresh → `status: 'pending'`, `history` has **one** line
`{ status: 'pending', by: ObjectId(Yasmine) }`. `notifications` → a document for the **admin**:
"New document request".

**The admin rejects (1:00)** — window **B** (admin), refresh the page:

1. Sidebar **Requests** → the queue (filter *To process*) shows Yasmine's transcript.
2. On the card click **Reject** → type the reason
   `Your tuition payment for this semester is not registered yet.` → **Reject**.
3. Toast 'Request moved to "Rejected". The student was notified.'

**Say:** "`PATCH /api/requests/:id/status`. Two server middlewares run first: `auth` checks the token,
`requireRole('admin')` checks the role. If a student sent this same request, the server would answer 403,
even if they built the button themselves. Then the controller checks the status flow from `rules.js`:
pending can become in progress, rejected or cancelled. A rejection without a reason is refused."

**Compass (45 s):** `documentrequests` → Refresh → the **same** `_id`, now `status: 'rejected'`,
`rejectReason: '…tuition…'`, and `history` has **two** lines; the second `by` is the admin's ObjectId.
*"This is an update, not a new document."* `notifications` → Refresh → "Request rejected" for Yasmine.

**The student sees it** — window **A**: the bell has a red dot (the app asks the server every 30 s;
refresh the page to see it at once) → click the bell → "Request rejected". The **Requests** page shows
the card **Rejected** with the reason.

---

## Part 4 — Teammate 4: Academic progress (2:30)

**The professor grades (1:00)** — window **C** (professor):

1. Sidebar **My courses** → *Course* **CS324 – Web Software Development (1 student)**.
2. Row **Yasmine Trabelsi**: *Labs* `80` · *Midterm* `62` → **Save** → toast "Scores saved for Yasmine
   Trabelsi. The student was notified."
3. Click the **+** in the *Absences* column (Record an absence) → 1.

**Compass:** `enrollments` → filter `{ absences: 1 }` → Find → the CS324 enrollment:
`scores: [ { name: 'Labs', score: 80 }, { name: 'Midterm', score: 62 }, { name: 'Project', score: null },
{ name: 'Final', score: null } ]`, `absences: 1`, `maxAbsences: 4`. *"The server checks that this professor
really teaches CS324 before saving."*

**The admin plans the exam (45 s)** — window **B** (admin):

1. Sidebar **Exams** → form: *Course* **CS324** · *Type* **Final** · *Date* in two weeks ·
   *Start* `09:00` · *End* `11:00` · *Room* **Amphitheater A** → **Create exam**.
2. On the new exam click **Auto-assign seats** → toast "1 seat(s) assigned for CS324. The students were notified."

**Compass:** `exams` → `course: ObjectId(…)`, `room: ObjectId(…)`, `type: 'final'`.
`examseats` → `exam: ObjectId(…)`, `student: ObjectId(Yasmine)`, `seat: '01'`.

**The student sees everything (45 s)** — window **A**:

1. Sidebar **Exams** → "Next exam: CS324 – Web Software Development, Final, Amphitheater A, **Seat 01**"
   with the countdown.
2. Sidebar **Final calculator** → choose **CS324**: the table shows Labs 80 and Midterm 62 (from MongoDB),
   current average **68.8 (D+)**, and the final score needed: **at least 58.4/100 to pass (45)** and
   **75/100 for full credit (50)** (the ungraded Project counts as 0).
3. **Dashboard** → the courses, the absence, the exam and the notifications all come from MongoDB.

**Closing line:**
> "Everything you saw was created live: one student, one lost item, two bookings, a request and its
> history, grades, an exam and a seat. All of it is in MongoDB, and the browser only keeps the login token."

---

## Plan B (if something goes wrong)

| Problem | Fix |
| ------- | --- |
| "Cannot reach the server" toast | the API stopped: look at the `[api]` lines of `npm run dev`, restart it |
| `MongoDB connection failed` | `brew services start mongodb-community`, then restart `npm run dev` |
| "An account with this email already exists." | the reset was skipped: sign up `yasmine.trabelsi2@medtech.tn` and continue |
| The 10:00 slot is "Past" or missing | choose any **Free** hour / slot on another day — the story is the same |
| The bell has no dot yet | refresh the page (it polls every 30 s) |
| Compass doesn't show the new document | click **Refresh** (↻); check the database is `smu_journey_plus` |
| Photo refused | it is bigger than 1 MB or not an image — use a smaller JPG (this refusal is itself a good demo of `upload.js`) |
