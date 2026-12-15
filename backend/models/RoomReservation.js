// models/RoomReservation.js  (Module 2 – Rooms)
// A user reserved a room for one hour (rooms open 08:00–18:00, booked by the hour).

const mongoose = require('mongoose');
const toJSON = require('../utils/toJSON');

const roomReservationSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // who reserved it
    date: { type: String, required: true }, // 'YYYY-MM-DD'
    start: { type: String, required: true }, // the hour: '10:00'
    end: { type: String, required: true }, // start + 1 hour: '11:00'
    purpose: { type: String, required: [true, 'Please give the purpose of the reservation.'], trim: true, maxlength: 200 },
    people: { type: Number, required: true, min: 1 }, // checked against the room capacity
    status: { type: String, enum: ['booked', 'cancelled'], default: 'booked' },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON }
);

// No double booking: one "booked" reservation per room + date + hour (same idea as office hours).
roomReservationSchema.index(
  { room: 1, date: 1, start: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);

// Indexes: "my reservations" (newest first), and the admin's list / one day of every room (by date).
roomReservationSchema.index({ user: 1, date: -1 });
roomReservationSchema.index({ date: -1, start: -1, _id: -1 });

module.exports = mongoose.model('RoomReservation', roomReservationSchema);
