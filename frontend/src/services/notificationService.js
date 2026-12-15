// notificationService.js
// The bell in the top bar, through the API (backend/controllers/notificationController.js).
// Notifications are created ON THE SERVER, right after the action that causes them
// (new booking, post removed...).

import { api } from './api';

// The API sends createdAt; the bell shows "date". Newest first (sorted by the server).
function toNotification(n) {
  return { ...n, date: n.createdAt };
}

export async function getNotifications() {
  const { notifications } = await api.get('/notifications');
  return notifications.map(toNotification);
}

export async function markAsRead(notificationId) {
  await api.patch(`/notifications/${notificationId}`, { read: true });
}

export async function markAllAsRead() {
  await api.patch('/notifications', { read: true });
}
