// models/AbsenceJustification.js  (Module 3 – Absences)
// A student sends a proof (medical certificate...) for one absence in one course.
// When the admin approves it, that enrollment loses one absence.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const absenceJustificationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    date: { type: String, required: true }, // day of the absence, 'YYYY-MM-DD'
    reason: { type: String, enum: ['medical', 'family', 'university', 'other'], required: true },
    details: { type: String, trim: true, maxlength: 500, default: '' }, // optional explanation
    // File name in the PRIVATE folder backend/proofs/ ('1764...pdf'). It is not a URL: the file is
    // read through GET /api/justifications/:id/proof, by its student or an admin only.
    proofFile: { type: String, required: true },
    proofName: { type: String, default: '' }, // original file name, shown to the admin
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    rejectReason: { type: String, trim: true, maxlength: 200, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // the admin
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON }
);

// Indexes: "my justifications" (newest first) and the admin list (by status, newest first).
absenceJustificationSchema.index({ student: 1, createdAt: -1 });
absenceJustificationSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('AbsenceJustification', absenceJustificationSchema);
