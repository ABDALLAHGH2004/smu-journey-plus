// api.js
// The ONE place where the front end talks to the Express API.
// Every service calls these helpers instead of writing fetch() itself.
//
//   const data = await api.get('/auth/me');
//   const data = await api.post('/auth/login', { email, password });
//
// What it does for every request:
//   1. adds "/api" in front of the path (Vite's proxy forwards /api to the server)
//   2. sends the body as JSON (or as a FormData form when it contains a file, e.g. a photo)
//   3. adds the login token:  Authorization: Bearer <token>
//   4. reads the JSON answer
//   5. if the status is an error (400, 401, 409, 500...), throws an Error with the
//      server's message, so pages can simply do  catch (error) { show(error.message) }
//   6. if the token has expired (401), logs the user out: see "Expired session" below

// ---------- The token: the ONLY thing the app keeps in localStorage ----------
// (Every other piece of data lives in MongoDB and comes from the API.)
const TOKEN_KEY = 'smu_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// ---------- Expired session ----------
// What to do when the server says the token is no longer valid. AuthContext gives us this
// function when the app starts (api.js can't import React's context by itself).
let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

// ---------- The request helpers ----------
// send(): does the request and checks the status. Used by request() (JSON answers) and
// getFile() (a file).
// method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'.
// body: a JS object (sent as JSON), a FormData (sent as a form, for files), or undefined.
async function send(method, path, body) {
  const headers = {};

  // FormData = a form with a file. The browser sets the Content-Type itself
  // ("multipart/form-data" + a separator), so we must NOT set it, and NOT JSON.stringify it.
  const isForm = body instanceof FormData;

  // A JS object: tell the server it's JSON.
  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
  }

  // Logged in? Prove it to the server with the token.
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
    });
  } catch {
    // fetch() itself fails only when the server can't be reached at all.
    throw new Error('Cannot reach the server. Is the API running (npm run dev)?');
  }

  // response.ok is true for status 200-299.
  if (!response.ok) {
    // Our API always answers JSON. If it doesn't (e.g. the proxy's own error page),
    // we keep an empty object instead of crashing.
    const data = await response.json().catch(() => ({}));

    // 401 although we sent a token = the token is expired (or the account was deleted).
    // Forget it and tell the app, which goes to /login with "Your session has expired".
    // /auth/login is excluded: there, 401 means "wrong password", not an expired session.
    // getToken() === token: several requests can fail together, only the first one acts.
    if (response.status === 401 && token && path !== '/auth/login' && getToken() === token) {
      clearToken();
      onSessionExpired();
    }

    const error = new Error(data.message || `Request failed (${response.status}).`);
    error.status = response.status; // e.g. 401 -> the caller knows the token is bad
    throw error;
  }

  return response;
}

async function request(method, path, body) {
  const response = await send(method, path, body);
  return response.json();
}

// A private file (absence proof). An <img src> or a link can't send our token, so we download
// the file with fetch() and make a temporary address for it ("blob:...") that only this tab knows.
// Call URL.revokeObjectURL(url) when it's no longer shown, to free the memory.
export async function getFile(path) {
  const response = await send('GET', path);
  return URL.createObjectURL(await response.blob());
}

// { type: 'lost', search: 'black bag', place: '' } -> '?type=lost&search=black+bag'
// Empty values are left out; URLSearchParams escapes the special characters.
export function toQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([name, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') params.append(name, String(value).trim());
  });
  const text = params.toString();
  return text ? `?${text}` : '';
}

// A list sent page by page: { items, page, pages, total }. Turns each item into the shape the
// pages use and keeps the rest:  mapPage(await api.get('/news?page=2'), toNews)
export function mapPage(result, toItem) {
  return { ...result, items: result.items.map(toItem) };
}

// Short names, one per HTTP method.
export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
};
