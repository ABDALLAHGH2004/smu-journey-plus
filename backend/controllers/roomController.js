// controllers/roomController.js  (Module 2 – Rooms)
// Rooms (seeded reference data) and their 1-hour reservations, 08:00–18:00.
// Like office hours, the free hours are NOT stored: they are calculated from the
// opening hours minus the reservations.

const Room = require('../models/Room');
const RoomReservation = require('../models/RoomReservation');
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');
const { OPENING, DATE_PATTERN, splitIntoSlots, addMinutes, hoursUntil, todayString, formatDay } = require('../utils/time');

// Every bookable hour of a day: ['08:00', '09:00', ..., '17:00']
const HOURS = splitIntoSlots(OPENING.start, OPENING.end, OPENING.slotMinutes);

// GET /api/rooms
async function listRooms(req, res) {
  const rooms = await Room.find().sort({ type: 1, name: 1 });
  res.json({ rooms });
}

// GET /api/rooms/availability?date=2026-11-30
// Every room with its hours that day:
//   [{ ...room, hours: [{ start, end, reservation: { id, userId } or null, past }] }]
// Only the id of the person who booked is sent (to show "Yours"), not their name.
async function getAvailability(req, res) {
  const date = req.query.date;
  if (!DATE_PATTERN.test(date || '')) throw httpError(400, 'Choose a date.');

  const [rooms, reservations] = await Promise.all([
    Room.find().sort({ type: 1, name: 1 }),
    RoomReservation.find({ date, status: 'booked' }),
  ]);

  const schedule = rooms.map((room) => ({
    ...room.toJSON(), // id, name, type, capacity, building, equipment
    hours: HOURS.map((start) => {
      const reservation = reservations.find((r) => r.room.equals(room._id) && r.start === start);
      return {
        start,
        end: addMinutes(start, OPENING.slotMinutes),
        reservation: reservation ? { id: reservation.id, userId: reservation.user.toString() } : null,
        past: hoursUntil(date, start) <= 0,
      };
    }),
  }));
  res.json({ rooms: schedule });
}

// POST /api/room-reservations   body { roomId, date, start, purpose, people }
async function bookRoom(req, res) {
  const { roomId, date, start } = req.body;
  const purpose = (req.body.purpose || '').trim();
  const people = Number(req.body.people);

  const room = await Room.findById(roomId);
  if (!room) throw httpError(404, 'Room not found.');
  if (!purpose) throw httpError(400, 'Please give the purpose of the reservation.');
  if (!Number.isInteger(people) || people < 1 || people > room.capacity) {
    throw httpError(400, `Number of people must be between 1 and ${room.capacity}.`);
  }
  if (!DATE_PATTERN.test(date || '') || !HOURS.includes(start)) {
    throw httpError(400, 'Rooms are open from 08:00 to 18:00.');
  }
  if (date < todayString() || hoursUntil(date, start) <= 0) throw httpError(400, 'This hour is already past.');

  // No double booking (friendly check; the unique index is the final guarantee).
  const taken = await RoomReservation.exists({ room: room._id, date, start, status: 'booked' });
  if (taken) throw httpError(409, 'Sorry, this room was just booked for this hour.');

  let reservation;
  try {
    reservation = await RoomReservation.create({
      room: room._id,
      user: req.user._id,
      date,
      start,
      end: addMinutes(start, OPENING.slotMinutes),
      purpose,
      people,
    });
  } catch (error) {
    if (error.code === 11000) throw httpError(409, 'Sorry, this room was just booked for this hour.');
    throw error;
  }
  res.status(201).json({ reservation: await reservation.populate('room', 'name building') });
}

// GET /api/room-reservations/mine   newest first
async function myReservations(req, res) {
  const reservations = await RoomReservation.find({ user: req.user._id })
    .sort({ date: -1, start: -1 })
    .populate('room', 'name building');
  res.json({ reservations });
}

// GET /api/room-reservations   (admin) everyone's, with who booked
async function allReservations(req, res) {
  const reservations = await RoomReservation.find()
    .sort({ date: -1, start: -1 })
    .populate('room', 'name building')
    .populate('user', 'firstName lastName email');
  res.json({ reservations });
}

// PATCH /api/room-reservations/:id/cancel   (the owner, or an admin)
// An admin cancelling someone else's reservation notifies that person.
async function cancelReservation(req, res) {
  const reservation = await RoomReservation.findById(req.params.id).populate('room', 'name');
  if (!reservation || reservation.status !== 'booked') throw httpError(400, 'This reservation cannot be cancelled.');

  const isOwner = reservation.user.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') throw httpError(403, 'You can only cancel your own reservations.');
  if (hoursUntil(reservation.date, reservation.start) <= 0) throw httpError(400, 'This reservation has already started.');

  reservation.status = 'cancelled';
  reservation.cancelledBy = req.user._id;
  await reservation.save();

  if (!isOwner) {
    await notify(
      reservation.user,
      'Reservation cancelled',
      `Your reservation of ${reservation.room.name} on ${formatDay(reservation.date)} at ${reservation.start} was cancelled by an administrator.`,
      '/rooms'
    );
  }
  res.json({ reservation });
}

module.exports = { listRooms, getAvailability, bookRoom, myReservations, allReservations, cancelReservation };
