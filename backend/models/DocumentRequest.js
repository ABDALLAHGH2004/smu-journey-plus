// models/DocumentRequest.js  (Module 3 – Requests)
// A student asks the administration for a document (certificate, transcript...).
// The allowed status changes are in config/rules.js -> REQUEST_TRANSITIONS.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const DOC_TYPES = ['enrollment_certificate', 'attendance_certificate', 'transcript', 'internship_agreement', 'other'];
const STATUSES = ['pending', 'in_progress', 'ready', 'collected', 'rejected', 'cancelled'];

// One line of the timeline: "in_progress on 28 Nov at 10:12 by Admin MedTech — note".
const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    date: { type: Date, default: Date.now },
    note: { type: String, default: '' },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // who made the change
  },
  { _id: false }
);

const documentRequestSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: DOC_TYPES, required: [true, 'Choose a document.'] },
    otherText: { type: String, trim: true, maxlength: 100, default: '' }, // the document's name when type = 'other'
    language: { type: String, enum: ['fr', 'en'], default: 'fr' },
    copies: { type: Number, min: [1, 'You can ask for 1 to 3 copies.'], max: [3, 'You can ask for 1 to 3 copies.'], default: 1 },
    comment: { type: String, trim: true, maxlength: 500, default: '' }, // the student's note
    status: { type: String, enum: STATUSES, default: 'pending' },
    history: [historySchema], // every status change, oldest first
    adminNote: { type: String, trim: true, maxlength: 200, default: '' }, // last note of the admin (e.g. "Office B, from 2 pm")
    rejectReason: { type: String, trim: true, maxlength: 200, default: '' }, // why it was rejected
  },
  { timestamps: true, toJSON }
);

// Indexes: "my requests" (newest first) and the admin queue (by status, newest first).
documentRequestSchema.index({ student: 1, createdAt: -1 });
documentRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('DocumentRequest', documentRequestSchema);
module.exports.DOC_TYPES = DOC_TYPES;
module.exports.STATUSES = STATUSES;
