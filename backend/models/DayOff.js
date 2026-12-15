// models/DayOff.js  (Module 2 – Office hours)
// A date when a professor is away: no slots that day (e.g. conference, exam supervision).
// When a day off is added, the meetings already booked that day are cancelled.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const dayOffSchema = new mongoose.Schema(
  {
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    reason: { type: String, trim: true, maxlength: 100, default: '' }, // shown to the students
  },
  { timestamps: true, toJSON }
);

// The same professor can't have the same day off twice.
dayOffSchema.index({ professor: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DayOff', dayOffSchema);
