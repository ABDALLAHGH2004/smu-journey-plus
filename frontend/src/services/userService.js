// userService.js
// Users, through the API (backend/controllers/userController.js).
// The SERVER decides who can see whom:
//   admin -> everyone, professor -> students and staff, student -> staff only.

import { api } from './api';

// Admin only: every user.
export async function getUsers() {
  const { users } = await api.get('/users');
  return users;
}

// role: 'student' | 'professor' | 'admin'
// Professors have their own public list (/api/professors, with their office).
export async function getUsersByRole(role) {
  if (role === 'professor') {
    const { professors } = await api.get('/professors');
    return professors;
  }
  const { users } = await api.get(`/users?role=${role}`);
  return users;
}

// Admin: change someone's role (never your own: the server refuses it).
export async function updateUserRole(id, role) {
  const { user } = await api.patch(`/users/${id}/role`, { role });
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
