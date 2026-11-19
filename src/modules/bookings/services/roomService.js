// roomService.js  (Module 2 – Bookings: rooms)
// Rooms (labs, club rooms, amphitheaters) and their reservations.
//
// Collections:
//   rooms            - { id, name, type: 'lab' | 'club' | 'amphitheater', capacity, building, equipment: [] }
//   roomReservations - { id, roomId, userId, date, start, end, purpose, people,
//                        status: 'booked' | 'cancelled', cancelledBy, createdAt }
//
// Like office hours, the hours of a room are NOT stored: opening hours (08:00–18:00)
// are split into 1-hour slots and the reservations are checked against them.

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';
import { splitIntoSlots } from './bookingService';
import { hoursUntil, addMinutes, todayString, toDateString, addDays, weekdayOf, formatLongDay } from '../utils/dates';

export const OPENING = { start: '08:00', end: '18:00', slotMinutes: 60 };

export const ROOM_TYPES = [
  { value: 'lab', label: 'Labs' },
  { value: 'club', label: 'Club meeting rooms' },
  { value: 'amphitheater', label: 'Amphitheaters' },
];

export async function getRooms() {
  await fakeDelay();
  return readCollection('rooms');
}

// Every room with its hours on one date:
// [{ ...room, hours: [{ start, end, reservation (or null), past (true/false) }] }]
export async function getRoomSchedule(date) {
  await fakeDelay();
  const reservations = readCollection('roomReservations').filter((r) => r.date === date && r.status === 'booked');

  return readCollection('rooms').map((room) => ({
    ...room,
    hours: splitIntoSlots(OPENING.start, OPENING.end, OPENING.slotMinutes).map((start) => ({
      start,
      end: addMinutes(start, OPENING.slotMinutes),
      // the reservation of this room at this hour, or null if free
      reservation: reservations.find((r) => r.roomId === room.id && r.start === start) || null,
      past: hoursUntil(date, start) <= 0,
    })),
  }));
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

// data: { roomId, userId, date, start, purpose, people }
export async function bookRoom(data) {
  await fakeDelay();
  const room = readCollection('rooms').find((r) => r.id === data.roomId);
  const reservations = readCollection('roomReservations'); // read now, not an old copy

  if (!room) throw new Error('Room not found.');
  if (!data.purpose.trim()) throw new Error('Please give the purpose of the reservation.');
  if (data.people < 1 || data.people > room.capacity) {
    throw new Error(`Number of people must be between 1 and ${room.capacity}.`);
  }
  if (!splitIntoSlots(OPENING.start, OPENING.end, OPENING.slotMinutes).includes(data.start)) {
    throw new Error('Rooms are open from 08:00 to 18:00.');
  }
  if (data.date < todayString() || hoursUntil(data.date, data.start) <= 0) {
    throw new Error('This hour is already past.');
  }
  // No double booking.
  const taken = reservations.some(
    (r) => r.roomId === data.roomId && r.date === data.date && r.start === data.start && r.status === 'booked'
  );
  if (taken) throw new Error('Sorry, this room was just booked for this hour.');

  const reservation = {
    ...data,
    purpose: data.purpose.trim(),
    id: generateId('rr'),
    end: addMinutes(data.start, OPENING.slotMinutes),
    status: 'booked',
    createdAt: new Date().toISOString(),
  };
  writeCollection('roomReservations', [...reservations, reservation]);
  return reservation;
}

// The owner or an admin can cancel a reservation that hasn't started.
export async function cancelReservation(reservationId, user) {
  await fakeDelay();
  const reservations = readCollection('roomReservations');
  const reservation = reservations.find((r) => r.id === reservationId);

  if (!reservation || reservation.status !== 'booked') throw new Error('This reservation cannot be cancelled.');
  if (reservation.userId !== user.id && user.role !== 'admin') {
    throw new Error('You can only cancel your own reservations.');
  }
  if (hoursUntil(reservation.date, reservation.start) <= 0) throw new Error('This reservation has already started.');

  const updated = { ...reservation, status: 'cancelled', cancelledBy: user.id };
  writeCollection('roomReservations', reservations.map((r) => (r.id === reservationId ? updated : r)));
  return updated;
}

// A reservation that is still booked and hasn't ended (used by the dashboard).
export function isUpcomingReservation(r) {
  return r.status === 'booked' && hoursUntil(r.date, r.end) > 0;
}

// Newest date first.
function byDateTimeDesc(a, b) {
  return `${b.date} ${b.start}`.localeCompare(`${a.date} ${a.start}`);
}

export async function getMyReservations(userId) {
  await fakeDelay();
  return readCollection('roomReservations').filter((r) => r.userId === userId).sort(byDateTimeDesc);
}

// Admin only.
export async function getAllReservations() {
  await fakeDelay();
  return readCollection('roomReservations').sort(byDateTimeDesc);
}
