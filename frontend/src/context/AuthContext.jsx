// AuthContext.jsx
// Shares the logged-in user with the whole app.
// Usage in any component:   const { user, login, signup, updateProfile, logout, hasRole } = useAuth();
// sessionExpired: true when the token expired while the app was open (the Login page says so).
// The user comes from the API (authService); only the login token is kept in localStorage.

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check if a session was saved (on first load / refresh).
  // ProtectedRoute waits for this, otherwise it would redirect to /login too early.
  const [loading, setLoading] = useState(true);

  const [sessionExpired, setSessionExpired] = useState(false);

  // When ANY request answers "token expired" (401), services/api.js calls this function:
  // no user any more -> ProtectedRoute shows /login, which explains why.
  useEffect(() => {
    authService.setSessionExpiredHandler(() => {
      setUser(null);
      setSessionExpired(true);
    });
  }, []);

  // On app start: if a token is saved, ask the API who it belongs to (GET /api/auth/me).
  // This is why a refresh keeps you logged in.
  useEffect(() => {
    authService.getCurrentUser().then((savedUser) => {
      setUser(savedUser);
      setLoading(false);
    });
  }, []);

  // Throws an Error if the credentials are wrong; the Login page catches it.
  const login = useCallback(async (email, password) => {
    const loggedUser = await authService.login(email, password);
    setUser(loggedUser);
    setSessionExpired(false);
    return loggedUser;
  }, []);

  // Creates a student account; the new student is logged in right away.
  // Throws an Error with the server's message (e.g. email already used); Signup page catches it.
  const signup = useCallback(async (data) => {
    const newUser = await authService.signup(data);
    setUser(newUser);
    setSessionExpired(false);
    return newUser;
  }, []);

  // Saves my profile; setUser shows the new name everywhere (top bar, dashboard) right away.
  const updateProfile = useCallback(async (data) => {
    setUser(await authService.updateProfile(data));
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  // hasRole('admin') or hasRole('student', 'professor') -> true / false
  const hasRole = useCallback((...roles) => user !== null && roles.includes(user.role), [user]);

  const value = { user, loading, sessionExpired, login, signup, updateProfile, logout, hasRole };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Small shortcut so components write useAuth() instead of useContext(AuthContext).
export function useAuth() {
  return useContext(AuthContext);
}
