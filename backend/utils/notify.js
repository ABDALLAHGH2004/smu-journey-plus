// utils/notify.js
// Creates notifications (they appear in the bell of the top bar).
// Controllers call these functions after an action that concerns someone else:
//   await notify(booking.professor, 'New booking', 'Ali Ben Salah booked Mon 23 Nov at 10:00.', '/office-hours');

const Notification = require('../models/Notification');
const User = require('../models/User');

// One person. link: the page to open when it's clicked (optional).
async function notify(userId, title, message, link = '') {
  return Notification.create({ user: userId, title, message, link });
}

// Several people, in ONE database call: list = [{ user, title, message, link }]
async function notifyMany(list) {
  return Notification.insertMany(list);
}

// The same message to everyone who has a role: notifyRole('admin', 'New request', '...', '/requests')
// Returns how many people received it.
async function notifyRole(role, title, message, link = '') {
  const users = await User.find({ role }, '_id');
  await notifyMany(users.map((user) => ({ user: user._id, title, message, link })));
  return users.length;
}

module.exports = { notify, notifyMany, notifyRole };
