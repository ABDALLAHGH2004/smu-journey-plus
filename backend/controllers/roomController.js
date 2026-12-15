// controllers/roomController.js  (Module 2 – Rooms)
// Rooms (managed by the admin) and their 1-hour reservations, 08:00–18:00.
// Like office hours, the free hours are NOT stored: they are calculated from the
// opening hours minus the reservations.

const Room = require('../models/Room');
const RoomReservation = require('../models/RoomReservation');
const Exam = require('../models/Exam');
const { notify } = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const seatCounts = require('../utils/seatCounts');
const {
  OPENING,
  isRealDate,
  splitIntoSlots,
  addMinutes,
  hoursUntil,
  upcomingFilter,
  todayString,
  formatDay,
} = require('../utils/time');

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
  if (!isRealDate(date)) throw httpError(400, 'Choose a valid date.');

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

// ======================= ROOMS: the admin =======================

// Find a room by id or stop with 404.
async function findRoomOr404(id) {
  const room = await Room.findById(id);
  if (!room) throw httpError(404, 'This room no longer exists.');
  return room;
}

// GET /api/rooms/:id
async function getRoom(req, res) {
  res.json({ room: await findRoomOr404(req.params.id) });
}

// "Projector, Whiteboard, " -> ['Projector', 'Whiteboard']
const toList = (text) => text.split(',').map((word) => word.trim()).filter(Boolean);

// POST /api/rooms   body { name, type, capacity, building, equipment: 'Projector, Whiteboard' }
// Two rooms can't have the same name (unique index -> 409).
async function createRoom(req, res) {
  const { equipment = '', ...fields } = req.body;
  const room = await Room.create({ ...fields, equipment: toList(equipment) });
  res.status(201).json({ room });
}

// PATCH /api/rooms/:id   same fields, all optional.
// The new capacity must still hold what is already planned in the room.
async function updateRoom(req, res) {
  const room = await findRoomOr404(req.params.id);
  const { equipment, ...fields } = req.body;

  if (fields.capacity !== undefined && fields.capacity < room.capacity) {
    const [biggest] = await RoomReservation.find({ room: room._id, status: 'booked', ...upcomingFilter() })
      .sort({ people: -1 })
      .limit(1);
    const counts = await seatCounts(await Exam.find({ room: room._id, ...upcomingFilter() }));
    const needed = Math.max(biggest ? biggest.people : 0, ...Object.values(counts));
    if (fields.capacity < needed) {
      throw httpError(409, `${needed} people are already planned in ${room.name}: the capacity can't be lower.`);
    }
  }

  room.set(fields);
  if (equipment !== undefined) room.equipment = toList(equipment);
  await room.save();
  res.json({ room });
}

// DELETE /api/rooms/:id   refused while something is planned in the room.
// The old reservations and exams stay in the history without their room ("Deleted room").
async function deleteRoom(req, res) {
  const room = await findRoomOr404(req.params.id);
  const [reservations, exams] = await Promise.all([
    RoomReservation.countDocuments({ room: room._id, status: 'booked', ...upcomingFilter() }),
    Exam.countDocuments({ room: room._id, ...upcomingFilter() }),
  ]);
  if (reservations + exams > 0) {
    throw httpError(409, `${room.name} still has ${reservations} upcoming reservation(s) and ${exams} exam(s).`);
  }
  await room.deleteOne();
  res.json({ message: `${room.name} was deleted.` });
}

// ======================= RESERVATIONS =======================

function checkCapacity(room, people) {
  if (people > room.capacity) throw httpError(400, `Number of people must be between 1 and ${room.capacity}.`);
}

// POST /api/room-reservations   body { roomId, date, start, purpose, people }
async function bookRoom(req, res) {
  const { roomId, date, start, purpose, people } = req.body;

  const room = await findRoomOr404(roomId);
  checkCapacity(room, people);
  if (!HOURS.includes(start)) throw httpError(400, 'Rooms are open from 08:00 to 18:00.');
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
  res.status(201).json({ reservation: await reservation.populate('room', 'name building capacity') });
}

// One page of reservations with the room and who booked it.
//   normal:           every reservation, latest date first
//   ?upcoming=true:   only the ones still to come, soonest first (the Schedule page)
function reservationsPage(req, filter) {
  const onlyUpcoming = req.query.upcoming === 'true';
  const fullFilter = onlyUpcoming ? { ...filter, status: 'booked', ...upcomingFilter() } : filter;
  const order = onlyUpcoming ? 1 : -1;
  return paginate(req, RoomReservation, fullFilter, (q) =>
    q
      .sort({ date: order, start: order, _id: order }) // _id: two rooms at the same hour keep their order
      .populate('room', 'name building capacity')
      .populate('user', 'firstName lastName email')
  );
}

// GET /api/room-reservations/mine?page=1
// "upcoming" = how many are still to come, for the title of the tab.
async function myReservations(req, res) {
  const mine = { user: req.user._id };
  const [result, upcoming] = await Promise.all([
    reservationsPage(req, mine),
    RoomReservation.countDocuments({ ...mine, status: 'booked', ...upcomingFilter() }),
  ]);
  res.json({ ...result, upcoming });
}

// GET /api/room-reservations?page=1   (admin) everyone's
async function allReservations(req, res) {
  res.json(await reservationsPage(req, {}));
}

// ---------- One reservation: its owner or an admin ----------

async function findMyReservation(id, user) {
  const reservation = await RoomReservation.findById(id)
    .populate('room', 'name building capacity')
    .populate('user', 'firstName lastName email');
  if (!reservation) throw httpError(404, 'This reservation no longer exists.');
  const isOwner = !!reservation.user && reservation.user.id === user.id;
  if (!isOwner && user.role !== 'admin') throw httpError(403, 'This is not your reservation.');
  return { reservation, isOwner };
}

// GET /api/room-reservations/:id
async function getReservation(req, res) {
  const { reservation } = await findMyReservation(req.params.id, req.user);
  res.json({ reservation });
}

// PATCH /api/room-reservations/:id   one URL, two uses (both only before it starts):
//   { status: 'cancelled' }   the owner or an admin cancels (the owner is notified)
//   { purpose, people }       the owner corrects it
async function updateReservation(req, res) {
  const { reservation, isOwner } = await findMyReservation(req.params.id, req.user);
  if (reservation.status !== 'booked') throw httpError(409, 'This reservation was already cancelled.');
  if (hoursUntil(reservation.date, reservation.start) <= 0) throw httpError(409, 'This reservation has already started.');

  const { status, ...changes } = req.body;
  if (status === 'cancelled') {
    reservation.set({ status, cancelledBy: req.user._id });
  } else {
    if (!isOwner) throw httpError(403, 'Only the person who booked can edit a reservation.');
    if (changes.people) checkCapacity(reservation.room, changes.people);
    reservation.set(changes);
  }
  await reservation.save();

  if (status === 'cancelled' && !isOwner && reservation.user) {
    await notify(
      reservation.user._id,
      'Reservation cancelled',
      `Your reservation of ${reservation.room.name} on ${formatDay(reservation.date)} at ${reservation.start} was cancelled by an administrator.`,
      '/rooms'
    );
  }
  res.json({ reservation });
}

// DELETE /api/room-reservations/:id   only once it is closed: cancelled, or finished.
async function deleteReservation(req, res) {
  const { reservation } = await findMyReservation(req.params.id, req.user);
  const finished = hoursUntil(reservation.date, reservation.end) <= 0;
  if (reservation.status === 'booked' && !finished) {
    throw httpError(409, 'Only a cancelled or finished reservation can be deleted.');
  }
  await reservation.deleteOne();
  res.json({ message: 'Reservation deleted.' });
}

module.exports = {
  listRooms,
  getAvailability,
  getRoom,
  createRoom,
  updateRoom,
  deleteRoom,
  bookRoom,
  myReservations,
  allReservations,
  getReservation,
  updateReservation,
  deleteReservation,
};
