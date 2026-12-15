// models/LostItem.js  (Module 1 – Lost & Found)
// One post on the Lost & Found board: something lost OR something found on campus.
//
// Who found it / who got it back:
//   - The finder is "foundBy" (a user of the app) OR "foundByName" (plain text when the
//     finder has no account, e.g. "Security guard at the main entrance").
//   - Same idea for the person who got the item back: "returnedTo" OR "returnedToName".
//   - FOUND post: the poster is the finder by default (they can give another name).
//   - LOST post: the finder is asked when the poster marks it returned, and the item is
//     returned to the poster.

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const CATEGORIES = ['electronics', 'cards', 'keys', 'bags', 'clothes', 'books', 'other'];

const lostItemSchema = new mongoose.Schema(
  {
    // 'lost' = I lost it, 'found' = I found it
    type: { type: String, enum: ['lost', 'found'], required: [true, 'Choose lost or found.'] },
    title: { type: String, required: [true, 'Title is required.'], trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    category: { type: String, enum: CATEGORIES, required: [true, 'Choose a category.'] },
    place: { type: String, required: [true, 'Choose a place.'], trim: true }, // 'Library', 'Amphi A'...
    date: { type: String, required: [true, 'Date is required.'] }, // day it was lost/found, 'YYYY-MM-DD'
    photoUrl: { type: String, default: '' }, // '/uploads/1764...jpg' or '' when there is no photo

    // The user who posted it (only they, or an admin, can change or delete it).
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Who found it: a user, or a name.
    foundBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    foundByName: { type: String, trim: true, maxlength: 100, default: '' },

    // 'open' = still looking / waiting for the owner, 'returned' = back with its owner
    status: { type: String, enum: ['open', 'returned'], default: 'open' },

    // Who got it back: a user, or a name. Filled when it's marked returned.
    returnedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    returnedToName: { type: String, trim: true, maxlength: 100, default: '' },
    returnedAt: { type: Date, default: null }, // used for "returned this month"
  },
  { timestamps: true, toJSON } // createdAt = posted on
);

// ---------- Indexes: MongoDB jumps to the right documents instead of reading the whole collection ----------
// 1. Text index: the search box. The title counts 3 times more than the description.
// 2. The order of the board: open items first, newest first.
// 3. "My posts".
lostItemSchema.index({ title: 'text', description: 'text' }, { weights: { title: 3, description: 1 } });
lostItemSchema.index({ status: 1, createdAt: -1 });
lostItemSchema.index({ postedBy: 1, createdAt: -1 });

module.exports = mongoose.model('LostItem', lostItemSchema);
module.exports.CATEGORIES = CATEGORIES;
module.exports.CATEGORIES = CATEGORIES;
