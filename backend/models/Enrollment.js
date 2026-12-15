// models/Enrollment.js  (Modules 3 and 4)
// One student in one course this semester: their scores and their absences.
// Created when the student signs up (all courses of the semester, no scores, 0 absences).
// The professor of the course fills the scores and records the absences.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

// The score of one grade component, e.g. { name: 'Midterm', score: 71 }.
// score null = not graded yet. The WEIGHT is not repeated here: it is in the course.
const scoreSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    score: { type: Number, min: 0, max: 100, default: null },
  },
  { _id: false }
);

const enrollmentSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    scores: [scoreSchema], // same order as course.components
    absences: { type: Number, default: 0, min: 0 },
    maxAbsences: { type: Number, required: true }, // copied from the course: reaching it = eliminated
  },
  { timestamps: true, toJSON }
);

// A student can be enrolled only once in the same course.
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

// Index: the students of a course (professor pages, seat plan).
enrollmentSchema.index({ course: 1 });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
