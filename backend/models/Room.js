// models/Room.js
// A room students and professors can book (labs, club rooms, amphitheaters).
// Reference data: created by the seed, not by users.

const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: ['lab', 'club', 'amphitheater'], required: true },
    capacity: { type: Number, required: true, min: 1 },
    building: { type: String, required: true, trim: true },
    equipment: [{ type: String, trim: true }], // e.g. ['Projector', 'Whiteboard']
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('Room', roomSchema);
