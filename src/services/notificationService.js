// notificationService.js
// Persistent notifications (the bell in the top bar).
// Any module can call addNotification() to notify a user, e.g. "Your request was approved".

import { readCollection, writeCollection, fakeDelay, generateId } from './storage';

// Newest first.
export async function getNotifications(userId) {
  await fakeDelay(200);
  return readCollection('notifications')
    .filter((n) => n.userId === userId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function addNotification(userId, title, message) {
  await fakeDelay(100);
  const notification = {
    id: generateId('n'),
    userId,
    title,
    message,
    date: new Date().toISOString(),
    read: false,
  };
  writeCollection('notifications', [...readCollection('notifications'), notification]);
  return notification;
}

export async function markAsRead(notificationId) {
  await fakeDelay(100);
  const updated = readCollection('notifications').map((n) =>
    n.id === notificationId ? { ...n, read: true } : n
  );
  writeCollection('notifications', updated);
}

export async function markAllAsRead(userId) {
  await fakeDelay(100);
  const updated = readCollection('notifications').map((n) =>
    n.userId === userId ? { ...n, read: true } : n
  );
  writeCollection('notifications', updated);
}
