// models/ProgramCourse.js
// The curriculum: every required course of the degree (reference data from the seed).
// Used by the Degree progress page to list the courses still to do.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const programCourseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // 'CS201'
    name: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 1 },
    year: { type: Number, required: true, min: 1, max: 5 }, // year of the program
  },
  { timestamps: true, toJSON }
);

module.exports = mongoose.model('ProgramCourse', programCourseSchema);
