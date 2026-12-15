// models/ExamSeat.js  (Module 4 – Exams)
// The seat of one student at one exam ("seat 07").

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const examSeatSchema = new mongoose.Schema(
  {
    exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam', required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seat: { type: String, required: true }, // '07'
  },
  { timestamps: true, toJSON }
);

// One seat per student per exam, and two students never get the same seat.
examSeatSchema.index({ exam: 1, student: 1 }, { unique: true });
examSeatSchema.index({ exam: 1, seat: 1 }, { unique: true });

// Index: "my exams" of a student.
examSeatSchema.index({ student: 1 });

module.exports = mongoose.model('ExamSeat', examSeatSchema);
