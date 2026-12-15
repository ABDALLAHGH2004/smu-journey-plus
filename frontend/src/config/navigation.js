// navigation.js
// ONE place that says which pages exist, which role can open them and which icon they use.
// Used by:  App.jsx (allowed roles on each route), Sidebar.jsx (which links to show),
//           BottomNav.jsx (phone tabs) and the search box in the top bar.
// If you add a page to your module, add it here too (tell the team, it's a shared file).

import {
  HouseDoor,
  Calendar3,
  Newspaper,
  Search,
  Speedometer2,
  PersonVideo3,
  DoorOpen,
  FileEarmarkText,
  CalendarX,
  Calculator,
  Mortarboard,
  CalendarEvent,
  JournalBookmark,
} from 'react-bootstrap-icons';

export const ROLES = {
  STUDENT: 'student',
  PROFESSOR: 'professor',
  ADMIN: 'admin',
};

const ALL = [ROLES.STUDENT, ROLES.PROFESSOR, ROLES.ADMIN];

// Each group = one section in the sidebar. The first group has no title.
// label: the text in the sidebar (each page shows its own title with PageHeader).
// badge: (optional) name of a counter computed in AppLayout ('requests' or 'absences').
export const NAV_GROUPS = [
  {
    name: '',
    links: [
      { path: '/', label: 'Dashboard', icon: HouseDoor, roles: ALL },
      { path: '/schedule', label: 'Schedule', icon: Calendar3, roles: ALL },
    ],
  },
  {
    name: 'Campus',
    links: [
      { path: '/news', label: 'Campus news', icon: Newspaper, roles: ALL },
      { path: '/lost-found', label: 'Lost & Found', icon: Search, roles: ALL },
      { path: '/office-hours', label: 'Office hours', icon: PersonVideo3, roles: [ROLES.STUDENT, ROLES.PROFESSOR] },
      { path: '/rooms', label: 'Room booking', icon: DoorOpen, roles: ALL },
    ],
  },
  {
    name: 'Administration',
    links: [
      { path: '/requests', label: 'Requests', icon: FileEarmarkText, roles: [ROLES.STUDENT, ROLES.ADMIN], badge: 'requests' },
      { path: '/absences', label: 'Absences', icon: CalendarX, roles: [ROLES.STUDENT, ROLES.ADMIN], badge: 'absences' },
      { path: '/admin', label: 'Lost & Found admin', icon: Speedometer2, roles: [ROLES.ADMIN] },
    ],
  },
  {
    name: 'Academics',
    links: [
      { path: '/calculator', label: 'Final calculator', icon: Calculator, roles: [ROLES.STUDENT] },
      { path: '/progress', label: 'Degree progress', icon: Mortarboard, roles: [ROLES.STUDENT] },
      { path: '/my-courses', label: 'My courses', icon: JournalBookmark, roles: [ROLES.PROFESSOR] },
      { path: '/exams', label: 'Exams', icon: CalendarEvent, roles: ALL },
    ],
  },
];

// Phone bottom bar: 4 tabs per role (+ a "More" button that opens the full menu).
export const BOTTOM_TABS = {
  student: [
    { path: '/', label: 'Home', icon: HouseDoor },
    { path: '/schedule', label: 'Schedule', icon: Calendar3 },
    { path: '/office-hours', label: 'Bookings', icon: PersonVideo3 },
    { path: '/progress', label: 'Academics', icon: Mortarboard },
  ],
  professor: [
    { path: '/', label: 'Home', icon: HouseDoor },
    { path: '/schedule', label: 'Schedule', icon: Calendar3 },
    { path: '/office-hours', label: 'Bookings', icon: PersonVideo3 },
    { path: '/my-courses', label: 'Courses', icon: JournalBookmark },
  ],
  admin: [
    { path: '/', label: 'Home', icon: HouseDoor },
    { path: '/requests', label: 'Requests', icon: FileEarmarkText },
    { path: '/absences', label: 'Absences', icon: CalendarX },
    { path: '/news', label: 'News', icon: Newspaper },
  ],
};

// Flat list of all links (handy to find one by path).
export const ALL_LINKS = NAV_GROUPS.flatMap((group) => group.links);

// Roles allowed on a path, e.g. rolesFor('/admin') -> ['admin'].
// A details page has the roles of its list: '/requests/:id' -> the roles of '/requests'.
export function rolesFor(path) {
  const listPath = `/${path.split('/')[1]}`; // '/requests/:id' -> '/requests', '/' -> '/'
  const link = ALL_LINKS.find((l) => l.path === listPath);
  return link ? link.roles : ALL;
}
