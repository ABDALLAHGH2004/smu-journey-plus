// storage.js
// The ONLY file in the project that talks to localStorage.
// Services use these helpers; pages and components never do.
// When we add a real backend, services will use fetch() instead and this file can go away.

// Every key is prefixed so our data doesn't mix with other apps on localhost.
const PREFIX = 'smu_';

// Read a whole collection (an array of objects). Returns [] if nothing is saved yet.
export function readCollection(name) {
  const raw = localStorage.getItem(PREFIX + name);
  return raw ? JSON.parse(raw) : [];
}

// Replace a whole collection with a new array.
export function writeCollection(name, items) {
  localStorage.setItem(PREFIX + name, JSON.stringify(items));
}

// Read / write / remove a single value (not a list), e.g. the logged-in user.
export function readValue(key) {
  const raw = localStorage.getItem(PREFIX + key);
  return raw ? JSON.parse(raw) : null;
}

export function writeValue(key, value) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function removeValue(key) {
  localStorage.removeItem(PREFIX + key);
}

// Wait a little so the app behaves like it is calling a real server
// (loading spinners appear, async code is really async).
export function fakeDelay(ms = 300) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Simple unique id: time + random part. Good enough for fake data.
export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
