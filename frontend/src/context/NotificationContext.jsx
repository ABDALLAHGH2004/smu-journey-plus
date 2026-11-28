// NotificationContext.jsx
// Two kinds of notifications:
//  1. Toasts: short pop-up messages ("Booking saved!") that disappear by themselves. Not saved.
//  2. Notifications: saved in MongoDB per user (via notificationService), shown in the bell.
//     They are created by the SERVER (new booking, post removed...). The bell asks the
//     server again every 30 seconds, so a new notification appears without a refresh.
//
// Usage:  const { showToast, notifications, unreadCount, markAllAsRead } = useNotifications();
//         showToast('Request sent!', 'success');   // variants: success, danger, warning, info

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { useAuth } from './AuthContext';
import * as notificationService from '../services/notificationService';

const NotificationContext = createContext(null);

// How often the bell asks the server for new notifications.
const POLL_EVERY_MS = 30 * 1000;

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [toasts, setToasts] = useState([]);

  // ---------- Toasts ----------
  const showToast = useCallback((message, variant = 'success') => {
    const id = Date.now() + Math.random(); // unique enough for a toast
    setToasts((current) => [...current, { id, message, variant }]);
  }, []);

  const removeToast = (id) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  };

  // ---------- Saved notifications ----------
  // We also remember WHOSE list it is, so after a logout / login with another account
  // we never show the previous user's notifications (not even for a split second).
  const [loaded, setLoaded] = useState({ userId: null, list: [] });

  // Reload after a change (mark as read...).
  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const list = await notificationService.getNotifications();
    setLoaded({ userId: user.id, list });
  }, [user]);

  // Load the list when the logged-in user changes (login / logout), then every 30 seconds.
  useEffect(() => {
    if (!user) return undefined;

    // .catch: if the server is briefly unreachable, keep the current list instead of crashing.
    const load = () =>
      notificationService
        .getNotifications()
        .then((list) => setLoaded({ userId: user.id, list }))
        .catch(() => {});

    load(); // right away
    const timer = setInterval(load, POLL_EVERY_MS); // then every 30 s

    // Cleanup: runs on logout, on a user change, or when the app closes.
    // Without it, the old timer would keep running (and keep asking for the old user).
    return () => clearInterval(timer);
  }, [user]);

  // The list shown in the bell: empty if it isn't the current user's list.
  const notifications = useMemo(
    () => (user && loaded.userId === user.id ? loaded.list : []),
    [user, loaded]
  );

  // Recomputed only when the list changes.
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const markAsRead = useCallback(
    async (id) => {
      await notificationService.markAsRead(id);
      loadNotifications();
    },
    [loadNotifications]
  );

  const markAllAsRead = useCallback(async () => {
    if (!user) return;
    await notificationService.markAllAsRead();
    loadNotifications();
  }, [user, loadNotifications]);

  // TEMPORARY (step 3 removes it): Requests and Absences are not on the server yet, so they
  // still notify people from the browser. Lost & Found and Bookings don't use this any more:
  // their notifications are created by the server.
  const notify = useCallback(
    async (userId, title, message) => {
      await notificationService.addNotification(userId, title, message);
      if (user && userId === user.id) loadNotifications();
    },
    [user, loadNotifications]
  );

  const value = { showToast, notifications, unreadCount, markAsRead, markAllAsRead, notify };

  return (
    <NotificationContext.Provider value={value}>
      {children}

      {/* Toasts are shown in the bottom-right corner, on top of everything */}
      <ToastContainer position="bottom-end" containerPosition="fixed" className="p-3 toast-area">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            className={`app-toast app-toast--${toast.variant}`}
            autohide
            delay={3500}
            onClose={() => removeToast(toast.id)}
          >
            {/* white card, dark text: the color is only the stripe on the left (see global.css) */}
            <Toast.Body className="d-flex justify-content-between align-items-center gap-3">
              {toast.message}
              <button type="button" className="btn-close" aria-label="Close" onClick={() => removeToast(toast.id)} />
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
