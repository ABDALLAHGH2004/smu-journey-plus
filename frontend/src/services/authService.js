// authService.js
// Sign up / log in / log out / "who is logged in", through the real API (backend/).
// Pages use these through AuthContext.
//
// The server answers { token, user }. We keep ONLY the token in localStorage
// (through api.js); the user always comes from the server.

import { api, getToken, saveToken, clearToken, setSessionExpiredHandler } from './api';

// AuthContext tells us here what to do when the token expires while the app is open.
export { setSessionExpiredHandler };

// data: { firstName, lastName, email, password, program, year }
// Creates a student account and logs it in. Throws the server's message on error
// (e.g. "An account with this email already exists.").
export async function signup(data) {
  const { token, user } = await api.post('/auth/signup', data);
  saveToken(token);
  return user;
}

// Resolves with the user, or throws "Wrong email or password."
export async function login(email, password) {
  const { token, user } = await api.post('/auth/login', { email: email.trim(), password });
  saveToken(token);
  return user;
}

// My profile. data: { firstName, lastName, program, year } -> the updated user
export async function updateProfile(data) {
  const { user } = await api.patch('/auth/me', data);
  return user;
}

// The server asks for the current password again before changing it.
export async function changePassword(currentPassword, newPassword) {
  await api.put('/auth/me/password', { currentPassword, newPassword });
}

// A token can't be "cancelled" on the server: logging out = forgetting it.
export async function logout() {
  clearToken();
}

// Called when the app starts (and after a refresh) to restore the session.
// No token -> nobody is logged in. Token -> ask the server who it belongs to.
export async function getCurrentUser() {
  if (!getToken()) {
    return null;
  }
  try {
    const { user } = await api.get('/auth/me');
    return user;
  } catch {
    // 401 (expired token): api.js already forgot the token. Other errors: show the login page.
    return null;
  }
}
