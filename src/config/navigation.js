// navigation.js
// ONE place that says which pages exist, which role can open them and which icon they use.
// Used by:  App.jsx (allowed roles on each route)  and  Sidebar.jsx (which links to show).
// If you add a page to your module, add it here too (tell the team, it's a shared file).

import {
  HouseDoor,
  Search,
  Speedometer2,
  PersonVideo3,
  DoorOpen,
  FileEarmarkText,
  CalendarX,
  Calculator,
  Mortarboard,
  CalendarEvent,
} from 'react-bootstrap-icons';

export const ROLES = {
  STUDENT: 'student',
  PROFESSOR: 'professor',
  ADMIN: 'admin',
};

const ALL = [ROLES.STUDENT, ROLES.PROFESSOR, ROLES.ADMIN];

// Each group = one section in the sidebar (one module).
// label: the text in the sidebar (each page shows its own title with PageHeader).
export const NAV_GROUPS = [
  {
    name: 'General',
    links: [{ path: '/', label: 'Dashboard', icon: HouseDoor, roles: ALL }],
  },
  {
    name: 'Lost & Found',
    links: [
      { path: '/lost-found', label: 'Lost & Found', icon: Search, roles: ALL },
      { path: '/admin', label: 'Admin dashboard', icon: Speedometer2, roles: [ROLES.ADMIN] },
    ],
  },
  {
    name: 'Bookings',
    links: [
      { path: '/office-hours', label: 'Office hours', icon: PersonVideo3, roles: [ROLES.STUDENT, ROLES.PROFESSOR] },
      { path: '/rooms', label: 'Room booking', icon: DoorOpen, roles: ALL },
    ],
  },
  {
    name: 'Requests & Absences',
    links: [
      { path: '/requests', label: 'Requests', icon: FileEarmarkText, roles: [ROLES.STUDENT, ROLES.ADMIN] },
      { path: '/absences', label: 'Absences', icon: CalendarX, roles: [ROLES.STUDENT, ROLES.ADMIN] },
    ],
  },
  {
    name: 'Academic Progress',
    links: [
      { path: '/calculator', label: 'Final calculator', icon: Calculator, roles: [ROLES.STUDENT] },
      { path: '/progress', label: 'Degree progress', icon: Mortarboard, roles: [ROLES.STUDENT] },
      { path: '/exams', label: 'Exams', icon: CalendarEvent, roles: [ROLES.STUDENT, ROLES.PROFESSOR] },
    ],
  },
];

// Flat list of all links (handy to find one by path).
export const ALL_LINKS = NAV_GROUPS.flatMap((group) => group.links);

// Roles allowed on a path, e.g. rolesFor('/admin') -> ['admin']
export function rolesFor(path) {
  const link = ALL_LINKS.find((l) => l.path === path);
  return link ? link.roles : ALL;
}
