// models/User.js
// One document = one account (student, professor or admin) in the "users" collection.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

// Every MedTech email ends with @medtech.tn, e.g. firstname.lastname@medtech.tn
const MEDTECH_EMAIL = /^[^\s@]+@medtech\.tn$/;

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, 'First name is required.'], trim: true, maxlength: 50 },
    lastName: { type: String, required: [true, 'Last name is required.'], trim: true, maxlength: 50 },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true, // MongoDB index: two accounts can't have the same email
      lowercase: true, // "Ali@MedTech.tn" is saved as "ali@medtech.tn"
      trim: true,
      match: [MEDTECH_EMAIL, 'Use your MedTech email (…@medtech.tn).'],
    },
    // We NEVER store the password itself, only its bcrypt hash.
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'professor', 'admin'], default: 'student' },

    // Students
    program: { type: String, trim: true, maxlength: 80 },
    year: { type: Number, min: 1, max: 5 },
    creditsCompleted: { type: Number, min: 0 }, // set to 0 at signup
    creditsRequired: { type: Number, min: 0 }, // set to 180 at signup (MedTech degree)

    // Professors
    department: { type: String, trim: true, maxlength: 80 },
    office: { type: String, trim: true, maxlength: 30 },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically

    // toJSON runs every time a user is sent with res.json(): it decides what the browser receives.
    toJSON: {
      transform(doc, ret) {
        toJSON.transform(doc, ret); // _id -> id, remove __v (utils/toJSON.js)
        delete ret.passwordHash; // the hash never leaves the server
        return ret;
      },
    },
  }
);

// mongoose.model('User', ...) -> collection "users"
// Index: the list of one role, in alphabetical order (the professors, the admin's user list).
userSchema.index({ role: 1, lastName: 1, firstName: 1 });

module.exports = mongoose.model('User', userSchema);
