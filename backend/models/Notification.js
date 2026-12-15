// models/Notification.js
// A message in a user's bell (top bar): "New booking", "Your post was removed"...
// Created on the server by utils/notify.js, right after the action that causes it.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who receives it
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    read: { type: Boolean, default: false },
    link: { type: String, default: '' }, // page to open when clicked, e.g. '/office-hours'
  },
  { timestamps: true, toJSON } // createdAt = when it was sent
);

// Index: the bell asks for "the 50 newest of this user" on every page.
notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
