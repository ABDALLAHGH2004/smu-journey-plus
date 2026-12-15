// models/OfficeHourBooking.js  (Module 2 – Office hours)
// A student booked a 15-minute slot with a professor.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const officeHourBookingSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    start: { type: String, required: true }, // '10:15'
    end: { type: String, required: true }, // '10:30' (start + slot length)
    office: { type: String, default: '' }, // copied from the professor's hours when booking
    course: { type: String, required: [true, 'Choose a course.'], trim: true, maxlength: 120 }, // 'CS324 – Web Software Development' or 'Other'
    reason: {
      type: String,
      enum: ['course_question', 'grades', 'project', 'other'],
      default: 'course_question',
    },
    message: { type: String, trim: true, maxlength: 500, default: '' }, // optional note for the professor

    // booked -> cancelled (by the student or the professor)
    // booked -> done / no_show (set by the professor after the meeting)
    status: { type: String, enum: ['booked', 'cancelled', 'done', 'no_show'], default: 'booked' },
    cancelReason: { type: String, trim: true, maxlength: 250, default: '' },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON }
);

// NO DOUBLE BOOKING, guaranteed by MongoDB itself:
// only ONE "booked" booking can exist for the same professor + date + start.
// partialFilterExpression: the rule only applies to booked ones, so a cancelled booking
// doesn't block the slot. Even if two students click at the same millisecond, the second
// insert fails with error code 11000 (the controller turns it into a 409 message).
officeHourBookingSchema.index(
  { professor: 1, date: 1, start: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);

// Index: "my bookings" of a student, by date.
// (A professor's meetings use the unique index above: it also starts with professor, date.)
officeHourBookingSchema.index({ student: 1, date: 1 });

module.exports = mongoose.model('OfficeHourBooking', officeHourBookingSchema);
