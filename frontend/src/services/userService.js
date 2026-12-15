// userService.js
// Users, through the API: the professors (everyone can read them) and the admin's user
// management (backend/controllers/professorController.js and userController.js).

import { api, toQuery } from './api';

// Every professor, A to Z: { id, firstName, lastName, email, department, office }
export async function getProfessors() {
  const { professors } = await api.get('/professors');
  return professors;
}

// Admin only. filters: { search (name or email), page } -> { items, page, pages, total }
export async function getUsers(filters) {
  return api.get(`/users${toQuery(filters)}`);
}

// Admin: change someone's role. The server refuses your own role, and a professor who still teaches.
export async function updateUserRole(id, role) {
  const { user } = await api.patch(`/users/${id}`, { role });
  return user;
}

// Admin: delete an account. The server also removes their posts and cancels their bookings.
export async function deleteUser(id) {
  await api.del(`/users/${id}`);
}

// ---------- Pure helpers (not async) ----------

// "Student · Year 3", "Professor · Computer Science", "Administrator"
export function getRoleText(user) {
  if (user.role === 'student') return `Student · Year ${user.year}`;
  if (user.role === 'professor') return `Professor · ${user.department}`;
  return 'Administrator';
}

// "Abdallah Ghalleb" -> "AG", "Dr. Sami Ben Ali" -> "SB" (the "Dr." title is skipped)
export function getInitials(user) {
  const first = user.firstName.replace('Dr. ', '');
  return `${first.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

// { firstName: 'Amira', lastName: 'Trabelsi' } -> 'Amira Trabelsi' ('' if no user)
export function fullName(user) {
  return user ? `${user.firstName} ${user.lastName}` : '';
}

// A reference sent by the API is either an id ('6b0a...') or, when the server
// "populated" it, the whole object ({ id, firstName, ... }). This returns the id in both cases.
export function idOf(value) {
  return value && typeof value === 'object' ? value.id : value;
}
