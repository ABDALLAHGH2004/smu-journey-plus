// models/News.js
// Campus news (conferences, student life...). Written by an admin; every student is notified.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const newsSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required.'], trim: true, maxlength: 100 },
    category: {
      type: String,
      enum: ['conference', 'student_life', 'research', 'announcement'],
      required: [true, 'Choose a category.'],
    },
    date: { type: String, required: [true, 'Date is required.'] }, // day of the event, 'YYYY-MM-DD'
    endDate: { type: String, default: '' }, // last day for a multi-day event ('' = one day)
    summary: { type: String, required: [true, 'Summary is required.'], trim: true, maxlength: 300 },
    body: { type: String, trim: true, maxlength: 3000, default: '' }, // the full text (optional)
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON }
);

// Index: the news list, newest event first.
newsSchema.index({ date: -1, createdAt: -1 });

module.exports = mongoose.model('News', newsSchema);
