// userService.js
// Read and manage users (used mostly by the Admin dashboard).

import { readCollection, writeCollection, fakeDelay } from './storage';

function withoutPassword(user) {
  const safeUser = { ...user }; // copy with spread so we don't change the original
  delete safeUser.password;
  return safeUser;
}

export async function getUsers() {
  await fakeDelay();
  return readCollection('users').map(withoutPassword);
}

// role: 'student' | 'professor' | 'admin'
export async function getUsersByRole(role) {
  const users = await getUsers();
  return users.filter((u) => u.role === role);
}

export async function getUserById(id) {
  const users = await getUsers();
  return users.find((u) => u.id === id) || null;
}

// changes: an object with only the fields to update, e.g. { role: 'admin' }
export async function updateUser(id, changes) {
  await fakeDelay();
  const users = readCollection('users');
  const updated = users.map((u) => (u.id === id ? { ...u, ...changes } : u));
  writeCollection('users', updated);
  return withoutPassword(updated.find((u) => u.id === id));
}

export async function deleteUser(id) {
  await fakeDelay();
  const users = readCollection('users');
  writeCollection('users', users.filter((u) => u.id !== id));
}
