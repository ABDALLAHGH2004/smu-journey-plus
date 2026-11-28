// controllers/notificationController.js
// The bell in the top bar: my notifications, mark one / all as read.
// Notifications are created by the other controllers (utils/notify.js).

const Notification = require('../models/Notification');
const User = require('../models/User');
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');

// GET /api/notifications   my 50 most recent notifications, newest first
async function myNotifications(req, res) {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ notifications });
}

// PATCH /api/notifications/:id/read
// The filter includes user: req.user._id, so nobody can mark someone else's notification.
async function markRead(req, res) {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { read: true },
    { returnDocument: 'after' } // return the document AFTER the change
  );
  if (!notification) throw httpError(404, 'Notification not found.');
  res.json({ notification });
}

// PATCH /api/notifications/read-all
async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read.' });
}

// POST /api/notifications   body { userId, title, message }
// TEMPORARY (remove in step 3): Requests, Absences and News are not on the server yet,
// so they still create their notifications from the browser. Once those modules have
// their own routes, the server will create these notifications itself (like bookings do).
async function createNotification(req, res) {
  const { userId, title, message } = req.body;
  if (!title || !message) throw httpError(400, 'Title and message are required.');
  const target = await User.findById(userId);
  if (!target) throw httpError(404, 'User not found.');
  const notification = await notify(target._id, title, message);
  res.status(201).json({ notification });
}

module.exports = { myNotifications, markRead, markAllRead, createNotification };
