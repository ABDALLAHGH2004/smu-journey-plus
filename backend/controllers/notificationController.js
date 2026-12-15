// controllers/notificationController.js
// The bell in the top bar: my notifications, mark one / all as read.
// Notifications are created by the other controllers (utils/notify.js).

const Notification = require('../models/Notification');
const httpError = require('../utils/httpError');

// GET /api/notifications   my 50 most recent notifications, newest first
async function myNotifications(req, res) {
  const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ notifications });
}

// PATCH /api/notifications/:id   body { read: true }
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

// PATCH /api/notifications   body { read: true }   all of them
async function markAllRead(req, res) {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'All notifications marked as read.' });
}

module.exports = { myNotifications, markRead, markAllRead };
