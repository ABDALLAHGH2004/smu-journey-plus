// models/Availability.js  (Module 2 – Office hours)
// ONE weekly row of a professor's office hours, e.g. "every Monday 10:00–12:00, office D-215".
// A professor has as many rows as they want. The free slots are NOT stored: they are
// calculated from these rows (see controllers/professorController.js -> getSlots).

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const availabilitySchema = new mongoose.Schema(
  {
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 }, // 0 = Sunday ... 6 = Saturday
    start: { type: String, required: true }, // '10:00'
    end: { type: String, required: true }, // '12:00'
    slotMinutes: { type: Number, default: 15, min: 5 }, // length of one meeting
    office: { type: String, trim: true, default: '' }, // where the meetings take place
  },
  { timestamps: true, toJSON }
);

// Index: the weekly hours of one professor (read for every slots list).
availabilitySchema.index({ professor: 1, dayOfWeek: 1 });

module.exports = mongoose.model('Availability', availabilitySchema);
