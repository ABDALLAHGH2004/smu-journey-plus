// authService.js
// Sign up / log in / log out / "who is logged in", through the real API (backend/).
// Pages use these through AuthContext.
//
// The server answers { token, user }. We keep ONLY the token in localStorage
// (through api.js); the user always comes from the server.

import { api, getToken, saveToken, clearToken } from './api';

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
  } catch (error) {
    // 401: the token is expired or invalid -> forget it and show the login page.
    if (error.status === 401) {
      clearToken();
    }
    return null;
  }
}
