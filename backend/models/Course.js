// models/Course.js
// A course of the program (CS210, CS324...). Reference data: created by the seed.
// components = how the final grade is built, e.g. Midterm 30% + Final 40% + ...
// (Each student's own scores and absences come in a later step.)

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

// One grade component. _id: false -> no id needed for these small sub-objects.
const componentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // "Midterm"
    weight: { type: Number, required: true, min: 1, max: 100 }, // in %
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 1 },
    // ref: 'User' -> stores the professor's id; .populate('professor') replaces it with the user.
    professor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    maxAbsences: { type: Number, required: true, min: 0 },
    components: {
      type: [componentSchema],
      // The weights must add up to 100 %, otherwise the final grade makes no sense.
      validate: {
        validator: (components) => components.reduce((sum, c) => sum + c.weight, 0) === 100,
        message: 'The component weights must add up to 100.',
      },
    },
  },
  {
    timestamps: true,
    toJSON, // _id -> id (see utils/toJSON.js)
  }
);

// Index: the courses a professor teaches.
courseSchema.index({ professor: 1 });

module.exports = mongoose.model('Course', courseSchema);
