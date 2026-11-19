// NotificationContext.jsx
// Two kinds of notifications:
//  1. Toasts: short pop-up messages ("Booking saved!") that disappear by themselves. Not saved.
//  2. Notifications: saved per user (via notificationService), shown in the bell dropdown.
//
// Usage:  const { showToast, notifications, unreadCount, markAllAsRead } = useNotifications();
//         showToast('Request sent!', 'success');   // variants: success, danger, warning, info

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { useAuth } from './AuthContext';
import * as notificationService from '../services/notificationService';

const NotificationContext = createContext(null);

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

  // Reload after a change (mark as read, new notification...).
  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const list = await notificationService.getNotifications(user.id);
    setLoaded({ userId: user.id, list });
  }, [user]);

  // Load the list every time the logged-in user changes (login / logout).
  useEffect(() => {
    if (!user) return;
    notificationService.getNotifications(user.id).then((list) => setLoaded({ userId: user.id, list }));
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
    await notificationService.markAllAsRead(user.id);
    loadNotifications();
  }, [user, loadNotifications]);

  // Save a notification for any user (e.g. notify a student that the admin approved a request).
  // If it's for the current user, the bell updates right away.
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
            bg={toast.variant}
            autohide
            delay={3500}
            onClose={() => removeToast(toast.id)}
          >
            {/* dark text on the yellow "warning" toast, white text on the others */}
            <Toast.Body
              className={`d-flex justify-content-between align-items-center gap-3 ${
                toast.variant === 'warning' ? 'text-dark' : 'text-white'
              }`}
            >
              {toast.message}
              <button
                type="button"
                className={`btn-close ${toast.variant === 'warning' ? '' : 'btn-close-white'}`}
                aria-label="Close"
                onClick={() => removeToast(toast.id)}
              />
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
