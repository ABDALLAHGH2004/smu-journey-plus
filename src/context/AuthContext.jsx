// AuthContext.jsx
// Shares the logged-in user with the whole app.
// Usage in any component:   const { user, login, logout, hasRole } = useAuth();

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true while we check if a session was saved (on first load / refresh).
  // ProtectedRoute waits for this, otherwise it would redirect to /login too early.
  const [loading, setLoading] = useState(true);

  // On app start: restore the saved session (this is why a refresh keeps you logged in).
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
    return loggedUser;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  // hasRole('admin') or hasRole('student', 'professor') -> true / false
  const hasRole = useCallback((...roles) => user !== null && roles.includes(user.role), [user]);

  const value = { user, loading, login, logout, hasRole };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Small shortcut so components write useAuth() instead of useContext(AuthContext).
export function useAuth() {
  return useContext(AuthContext);
}
