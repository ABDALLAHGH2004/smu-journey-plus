// utils/notify.js
// Creates a notification for a user (it appears in their bell in the top bar).
// Controllers call it after an action that concerns someone else, e.g.:
//   await notify(booking.professor, 'New booking', 'Ali Ben Salah booked Mon 23 Nov at 10:00.', '/office-hours');

const Notification = require('../models/Notification');

// userId: the user who receives it. link: the page to open when it's clicked (optional).
async function notify(userId, title, message, link = '') {
  return Notification.create({ user: userId, title, message, link });
}

module.exports = notify;
