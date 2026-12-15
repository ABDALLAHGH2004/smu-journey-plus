// models/Exam.js  (Module 4 – Exams)
// One exam session of a course, created by the admin. The seats are in ExamSeat.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const examSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: [true, 'Choose a course.'] },
    type: { type: String, enum: ['midterm', 'final', 'makeup'], required: true },
    date: { type: String, required: [true, 'Choose a date.'] }, // 'YYYY-MM-DD'
    start: { type: String, required: true }, // '09:00'
    end: { type: String, required: true }, // '11:00'
    // A real room of the campus (seeded), so we know its capacity for the seats.
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: [true, 'Choose a room.'] },
  },
  { timestamps: true, toJSON }
);

// Indexes: the admin's list by date, the room clash check (same room, same day) and the exams
// of a professor's courses.
examSchema.index({ date: 1, start: 1, _id: 1 });
examSchema.index({ room: 1, date: 1 });
examSchema.index({ course: 1, date: 1 });

module.exports = mongoose.model('Exam', examSchema);
