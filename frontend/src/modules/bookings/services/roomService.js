// roomService.js  (Module 2 – Bookings: rooms)
// Rooms (labs, club rooms, amphitheaters) and their reservations, through the API
// (backend/controllers/roomController.js).
//
// Reservation shape used by the pages:
//   { id, roomId, roomName, roomBuilding, userId, userName, date, start, end, purpose, people,
//     status: 'booked' | 'cancelled' }
//
// Like office hours, the hours of a room are NOT stored: the server splits the opening
// hours (08:00–18:00) into 1-hour slots and checks the reservations against them.

import { api, toQuery, mapPage } from '../../../services/api';
import { fullName, idOf } from '../../../services/userService';
import { hoursUntil, addMinutes, todayString, toDateString, addDays, weekdayOf, formatLongDay } from '../../../utils/dates';

export const OPENING = { start: '08:00', end: '18:00', slotMinutes: 60 };

export const ROOM_TYPES = [
  { value: 'lab', label: 'Labs' },
  { value: 'club', label: 'Club meeting rooms' },
  { value: 'amphitheater', label: 'Amphitheaters' },
];

// One API reservation -> one page reservation (room and user can be an id or an object).
function toReservation(r) {
  return {
    ...r,
    roomId: idOf(r.room),
    // r.room is null when the admin deleted the room since (old reservations stay in the history)
    roomName: r.room ? r.room.name : 'Deleted room',
    roomBuilding: r.room ? r.room.building : '',
    roomCapacity: r.room ? r.room.capacity : 0,
    userId: idOf(r.user),
    userName: typeof r.user === 'object' ? fullName(r.user) : '',
  };
}

export async function getRooms() {
  const { rooms } = await api.get('/rooms');
  return rooms;
}

// Admin: the list of rooms. data: { name, type, capacity, building, equipment: 'Projector, Whiteboard' }
export async function createRoom(data) {
  const { room } = await api.post('/rooms', data);
  return room;
}

export async function updateRoom(id, data) {
  const { room } = await api.patch(`/rooms/${id}`, data);
  return room;
}

// Refused by the server while a reservation or an exam is planned in the room.
export async function deleteRoom(id) {
  await api.del(`/rooms/${id}`);
}

// Every room with its hours on one date (calculated by the server):
// [{ ...room, hours: [{ start, end, reservation: { id, userId } or null, past }] }]
export async function getRoomSchedule(date) {
  const { rooms } = await api.get(`/rooms/availability?date=${date}`);
  return rooms;
}

// ---------- Which day to show when the page opens ----------
// These two don't read any data, they only look at the clock, so they are not async.

// Start of the last hour of the day ('17:00' when rooms close at 18:00).
const LAST_HOUR = addMinutes(OPENING.end, -OPENING.slotMinutes);

// true if the date is a Saturday or a Sunday
function isWeekend(dateString) {
  const day = weekdayOf(dateString);
  return day === 0 || day === 6;
}

// The first day that still has an hour you can book: today, or tomorrow once the last
// hour of today has started. Used as the "min" of the date field, so the user can never
// pick a day where every hour is "Past".
export function firstBookableDay() {
  const today = todayString();
  return hoursUntil(today, LAST_HOUR) > 0 ? today : toDateString(addDays(new Date(), 1));
}

// The day shown when the page opens: the first bookable day that is not a weekend.
// Returns { date, note }. note explains why it's not today ('' when it is today), e.g.
// "Today's booking hours are over, showing Friday 20 Nov."
export function defaultBookingDay() {
  const today = todayString();
  let date = firstBookableDay();
  // Skip Saturday and Sunday.
  while (isWeekend(date)) {
    date = toDateString(addDays(new Date(`${date}T00:00`), 1));
  }

  let note = '';
  if (date !== today) {
    const reason = isWeekend(today) ? "It's the weekend" : "Today's booking hours are over";
    note = `${reason}, showing ${formatLongDay(date)}.`;
  }
  return { date, note };
}

// data: { roomId, date, start, purpose, people }
// The server checks capacity, opening hours, past hours and double booking.
export async function bookRoom(data) {
  const { reservation } = await api.post('/room-reservations', data);
  return toReservation(reservation);
}

// The owner or an admin can cancel a reservation that hasn't started.
// When an admin cancels someone else's reservation, the server notifies that person.
export async function cancelReservation(reservationId) {
  const { reservation } = await api.patch(`/room-reservations/${reservationId}`, { status: 'cancelled' });
  return toReservation(reservation);
}

// The owner corrects the purpose or the number of people, before it starts.
export async function updateReservation(reservationId, changes) {
  const { reservation } = await api.patch(`/room-reservations/${reservationId}`, changes);
  return toReservation(reservation);
}

// The owner or an admin, only a cancelled or finished reservation.
export async function deleteReservation(reservationId) {
  await api.del(`/room-reservations/${reservationId}`);
}

// The logged-in user's reservations, latest date first.
// -> { items, page, pages, total, upcoming (how many are still to come) }
export async function getMyReservations(page = 1) {
  return mapPage(await api.get(`/room-reservations/mine${toQuery({ page })}`), toReservation);
}

// Admin only: everyone's reservations, with who booked them. -> { items, page, pages, total }
export async function getAllReservations(page = 1) {
  return mapPage(await api.get(`/room-reservations${toQuery({ page })}`), toReservation);
}

// The reservations still to come, soonest first, for the Schedule page and the dashboards
// (100 at most). everyone: true = the whole campus (admin only), false = only mine.
export async function getUpcomingReservations(everyone) {
  const path = everyone ? '/room-reservations' : '/room-reservations/mine';
  const { items } = await api.get(`${path}?upcoming=true&limit=100`);
  return items.map(toReservation);
}
