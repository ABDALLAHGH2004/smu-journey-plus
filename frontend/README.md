# SMU Journey+

CS324 – Web Software Development · MedTech / SMU, Tunis

**SMU Journey+** is a web app that adds the services missing from the university's "SMU Journey" mobile app.
One login, three roles (**student**, **professor**, **admin**) and four modules:

| # | Module | What it does |
|---|--------|--------------|
| 1 | **Lost & Found + Admin dashboard** | Students post lost/found items (photo, place, category). Admins see stats and manage users and posts. |
| 2 | **Bookings** | Book office hours with professors (weekly free hours split into 15-minute slots) and book rooms (labs, club rooms, amphitheater). |
| 3 | **Requests & Absences** | Request official documents and track their status; upload proof to justify an absence (admin approves/rejects); absence alerts. |
| 4 | **Academic Progress** | Final exam calculator, degree progress tracker (credits done/left), exams calendar (date, room, seat, countdown). |

There is **no backend yet**: all data is fake and saved in the browser's `localStorage`, behind a service layer that behaves like a real API.

---

## Install and run

You need Node.js 20 or newer.

```bash
npm install       # once, after cloning
npm run dev       # start the dev server -> http://localhost:5173
npm run build     # production build (must pass before merging)
npm run lint      # check the code
```

## Demo accounts

Password is **`1234`** for every account. The login page also has **quick login** buttons.

| Role | Name | Email |
|------|------|-------|
| Student | Abdallah Ghalleb | abdallah.ghalleb@medtech.tn |
| Student | Souha Gharsalli | souha.gharsalli@medtech.tn |
| Professor | Dr. Sami Ben Ali | professor@medtech.tn |
| Admin | Admin Demo | admin@medtech.tn |

To start over with the original data: user menu (top right) → **Reset demo data**.

---

## Folder structure

```
src/
  main.jsx                 # entry: loads CSS, seeds fake data, wraps App with Router + contexts
  App.jsx                  # routes only
  config/navigation.js     # list of pages: path, sidebar label, icon, allowed roles
  styles/global.css        # colors (CSS variables) + all global styles
  context/
    AuthContext.jsx        # useAuth(): user, login(), logout(), hasRole()
    NotificationContext.jsx# useNotifications(): showToast(), notifications, unreadCount, markAllAsRead(), notify()
  services/                # the ONLY place that reads/writes data
    storage.js             # localStorage helpers + fakeDelay + generateId
    seed.js                # initial fake data (users, courses, notifications)
    authService.js
    userService.js
    courseService.js       # courses, grades, absences (shared by modules 3 and 4)
    notificationService.js
  components/              # shared UI used by every module
    layout/                # AppLayout, Sidebar, TopBar
    ProtectedRoute.jsx     # login + role check
    PageHeader.jsx  StatCard.jsx  EmptyState.jsx  ConfirmModal.jsx  StatusBadge.jsx  LoadingSpinner.jsx
  pages/                   # LoginPage, DashboardPage, NotFoundPage
  modules/                 # one folder per team member
    lostfound/  { pages/, components/, services/ }
    bookings/   { pages/, components/, services/ }
    requests/   { pages/, components/, services/ }
    progress/   { pages/, components/, services/ }
```

### How data flows

```
Page  ──calls──▶  service (async, returns a Promise)  ──▶  storage.js  ──▶  localStorage
```

Pages never touch `localStorage`. Later we only rewrite the **inside** of the services with `fetch()` calls to a real backend, and no page has to change.

```jsx
// Example in a page
const [items, setItems] = useState([]);
useEffect(() => {
  getItems().then(setItems);
}, []);
```

### Using the shared pieces

```jsx
const { user, hasRole } = useAuth();               // who is logged in
const { showToast, notify } = useNotifications();  // feedback

showToast('Booking saved!', 'success');            // success | danger | warning | info
notify(studentId, 'Request ready', 'Your transcript is ready.'); // saved, shows in the bell

<PageHeader title="My bookings" actions={<Button>New</Button>} />
<StatCard label="Pending" value={3} icon={Clock} variant="warning" />
<StatusBadge status="approved" />
<EmptyState title="No bookings yet" />
<ConfirmModal show={show} onConfirm={...} onClose={...} />
```

Colors: always use the CSS variables from `global.css` (`var(--color-accent)`, `var(--color-surface)`…), never hard-coded colors.

### Adding a page to your module

1. Create the page in `src/modules/<your-module>/pages/`.
2. Add a `<Route>` in `App.jsx` (in the `PROTECTED_PAGES` list).
3. Add the link (path, label, icon, roles) in `src/config/navigation.js`.

Steps 2 and 3 edit shared files, so tell the team first.

---

## Module owners

| Module | Folder | Branch | Owner |
|--------|--------|--------|-------|
| 1 – Lost & Found + Admin dashboard | `src/modules/lostfound` | `feature/lost-found` | |
| 2 – Bookings | `src/modules/bookings` | `feature/bookings` | |
| 3 – Requests & Absences | `src/modules/requests` | `feature/requests` | |
| 4 – Academic Progress | `src/modules/progress` | `feature/progress` | |

## Team rules

1. **Only edit your own module folder** (`src/modules/<your-module>/`).
2. **Shared files** (`components/`, `context/`, `services/`, `config/`, `styles/`, `App.jsx`, `seed.js`) change **only after telling the team**.
3. **Always go through services.** Never use `localStorage` in a page or component.
4. **One Git branch per person**: `feature/lost-found`, `feature/bookings`, `feature/requests`, `feature/progress`.
5. **Merge into `main` only through pull requests**, after `npm run build` passes. Pull `main` into your branch often to avoid big conflicts.
6. Keep the code simple and commented: every line must be explainable at the defense.

```bash
git checkout main && git pull
git checkout -b feature/bookings      # once
# ... work, commit often ...
git push -u origin feature/bookings   # then open a pull request on GitHub
```
