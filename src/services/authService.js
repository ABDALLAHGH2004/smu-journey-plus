// authService.js
// Login / logout / "who is logged in". Pages use these through AuthContext.
// Later: login() becomes fetch('/api/login', ...) and the session is a token.

import { readCollection, readValue, writeValue, removeValue, fakeDelay } from './storage';

const SESSION_KEY = 'currentUser';

// Never send the password to the UI: copy the user without it.
function withoutPassword(user) {
  const safeUser = { ...user }; // copy with spread so we don't change the original
  delete safeUser.password;
  return safeUser;
}

// Check email + password. Resolves with the user, or rejects with an Error.
export async function login(email, password) {
  await fakeDelay(400);
  const users = readCollection('users');
  const user = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
  );
  if (!user) {
    throw new Error('Wrong email or password.');
  }
  const safeUser = withoutPassword(user);
  writeValue(SESSION_KEY, safeUser); // keep the session after a page refresh
  return safeUser;
}

export async function logout() {
  await fakeDelay(100);
  removeValue(SESSION_KEY);
}

// Returns the saved user (or null). Used when the app starts, to restore the session.
export async function getCurrentUser() {
  return readValue(SESSION_KEY);
}
