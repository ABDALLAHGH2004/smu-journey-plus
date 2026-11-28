// utils/notifyAdmins.js
// Sends the same notification to every admin (new request, new absence proof...).

const User = require('../models/User');
const notify = require('./notify');

async function notifyAdmins(title, message, link = '') {
  const admins = await User.find({ role: 'admin' });
  // Promise.all: create all the notifications at the same time.
  await Promise.all(admins.map((admin) => notify(admin._id, title, message, link)));
}

module.exports = notifyAdmins;
