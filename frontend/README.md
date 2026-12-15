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

This folder is the **React front end**. Every piece of data lives in **MongoDB** and goes through the
**Express API** in [`../backend`](../backend/README.md). There is no fake data: at first start the
database only has the reference data of the backend seed (staff accounts, rooms, courses, curriculum).
The browser keeps **only the login token** in `localStorage`.

---

## Install and run

You need Node.js 20 or newer and MongoDB running locally (see [`../backend/README.md`](../backend/README.md)).
From the **project root** (`webproject/`):

```bash
npm run install:all   # once: root + backend + frontend packages
npm run seed          # reference data (staff, rooms, courses, curriculum)
npm run dev           # API on :5001 + this app on http://localhost:5173
npm run build         # production build of the front end (must pass before merging)
npm run lint          # check the code
```

## Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@medtech.tn | `SEED_ADMIN_PASSWORD` in `backend/.env` |
| Professor | sami.benali@medtech.tn, leila.mansour@medtech.tn, karim.haddad@medtech.tn | `SEED_PROFESSOR_PASSWORD` in `backend/.env` |
| Student | create your own account on **/signup** (a `@medtech.tn` email) | your choice |

A new student is enrolled in the 6 courses of the semester with no grades and 0 absences.
Professors enter grades and absences on **My courses**.

---

## Folder structure

```
src/
  main.jsx                 # entry: loads CSS, loads the rules (GET /api/config), wraps App with Router + contexts
  App.jsx                  # routes only; the code of each page is loaded on demand (React.lazy)
  config/navigation.js     # list of pages: path, sidebar label, icon, allowed roles (programs.js: the degree programs)
  hooks/                   # useLoad (loading / error / data), useUrlFilters (filters and page in the address)
  utils/dates.js           # every date helper
  styles/global.css        # colors (CSS variables) + all global styles
  context/
    AuthContext.jsx        # useAuth(): user, login(), logout(), updateProfile(), hasRole()
    NotificationContext.jsx# useNotifications(): showToast(), notifications (read from the API every 30 s), unreadCount
  services/                # the ONLY place that talks to the API
    api.js                 # fetch helper: adds the token, parses JSON, throws the server's message, logs out on an expired token
    config.js              # the rules from GET /api/config (pass 45 / full credit 50, request flow, booking rules)
    authService.js  userService.js  notificationService.js  dashboardService.js  agendaService.js
    courseService.js       # courses, grades, absences (shared by modules 3 and 4, and "My courses")
  components/              # shared UI used by every module
    layout/                # AppLayout, Sidebar, TopBar
    ProtectedRoute.jsx     # login + role check
    PageHeader.jsx  StatCard.jsx  EmptyState.jsx  ConfirmModal.jsx  StatusBadge.jsx  LoadingSpinner.jsx
    ErrorState.jsx  ActionButton.jsx  PageNav.jsx  SearchField.jsx  ErrorBoundary.jsx ...
  pages/                   # LoginPage, SignupPage, DashboardPage (+ dashboard/), SchedulePage, ProfilePage, NotFoundPage
  modules/                 # one folder per team member
    lostfound/  { pages/, components/, services/ }
    bookings/   { pages/, components/, services/ }
    requests/   { pages/, components/, services/ }
    progress/   { pages/, components/, services/ }
```

### How data flows

```
Page  ──calls──▶  service  ──▶  api.js (fetch + token)  ──▶  Vite proxy /api  ──▶  Express  ──▶  MongoDB
```

Pages never call `fetch()` and never touch `localStorage`: they call a service. The rules
(who can do what, pass mark, double booking...) are checked **on the server**; the notifications are
created **by the server** too.

```jsx
// Example in a page
const { id } = useParams();                            // /lost-found/:id
const load = useCallback(() => getItem(id), [id]);     // GET /api/lost-items/:id
const { data: item, error, reload } = useLoad(load);
if (error) return <ErrorState error={error} onRetry={reload} />;   // "Try again"
if (!item) return <LoadingSpinner />;
```

### Using the shared pieces

```jsx
const { user, hasRole } = useAuth();               // who is logged in
const { showToast } = useNotifications();          // feedback

showToast('Booking saved!', 'success');            // success | danger | warning | info
// (bell notifications are created by the server, e.g. utils/notify.js in the backend)

<PageHeader title="My bookings" actions={<Button>New</Button>} />
<StatCard label="Pending" value={3} />                // a figure under a rule
<StatusBadge status="approved" />                    // a colored dot + the word
<EmptyState title="No bookings yet" />
<FilterField label="Category" htmlFor="my-id">...</FilterField>  // a filter with a visible label
<ConfirmModal show={show} onConfirm={...} onClose={...} />   // stays open with a spinner until the server answers
<ActionButton onClick={asyncFunction}>Done</ActionButton>     // spinner while working, toast if it fails
<PageNav result={result} onPage={...} />                      // previous / next, hidden if one page
```

Colors: always use the CSS variables from `global.css` (`var(--color-accent)`, `var(--color-surface)`…), never hard-coded colors.

### The look: "Campus registry"

Calm and institutional, like a university's printed timetable or transcript (all the rules are at the top of
`src/styles/global.css`):

- **Colors:** warm paper background, white cards, warm near-black ink, 1px lines, no shadows on the page.
  **One accent**, MedTech blue, only for the main button, links, the focus ring, the current page and charts.
  MedTech lime appears only in the logo mark.
- **Type:** titles and big figures in **Newsreader** (serif), everything else in **Hanken Grotesk**. Both are
  self-hosted in `public/fonts/` (they work without Wi-Fi). Sentence case everywhere, no small capitals.
  Headings go h1 (page) → h2 (sections) → h3, one size per level (`--t-h1`, `--t-h2`, `--t-h3`).
- **Buttons:** one filled blue button per view (the main action); every other button is white with a grey border.
- **Accessibility:** text at 7:1 contrast or more, every control 44px tall, a visible focus ring, a
  "Skip to content" link, visible labels on filters, no sideways scrolling at 375px.
- **Motion:** buttons darken on hover and press down 1px, clickable cards lift 2px; nothing fades in, and
  nothing moves when the system's "reduce motion" setting is on.

### Adding a page to your module

1. Create the page in `src/modules/<your-module>/pages/`.
2. Add it in `App.jsx`: `const MyPage = lazy(() => import('...'))`, then a line in the `PROTECTED_PAGES` list.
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
2. **Shared files** (`components/`, `context/`, `services/`, `config/`, `styles/`, `App.jsx`) change **only after telling the team**.
3. **Always go through services.** Never call `fetch()` or use `localStorage` in a page or component.
4. **One Git branch per person**: `feature/lost-found`, `feature/bookings`, `feature/requests`, `feature/progress`.
5. **Merge into `main` only through pull requests**, after `npm run build` passes. Pull `main` into your branch often to avoid big conflicts.
6. Keep the code simple and commented: every line must be explainable at the defense.

```bash
git checkout main && git pull
git checkout -b feature/bookings      # once
# ... work, commit often ...
git push -u origin feature/bookings   # then open a pull request on GitHub
```
