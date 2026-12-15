// utils/time.js
// Small date/time helpers for the bookings (plain JavaScript, no library).
// Formats used in the whole API (the same as the front end and the HTML inputs):
//   date: 'YYYY-MM-DD'      time: 'HH:MM'
// They are stored as plain strings in MongoDB: no timezone surprises, easy to compare
// ('2026-11-23' < '2026-11-24' works on strings) and easy to read in Compass.

// The booking rules live in config/rules.js (sent to the browser by GET /api/config).
const { BOOKING_RULES: RULES } = require('../config/rules');

// Rooms open 08:00–18:00, booked by the hour.
const OPENING = { start: '08:00', end: '18:00', slotMinutes: 60 };

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/; // 2026-11-23
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/; // 09:30

// true if the text is a day that exists: '2026-02-30' has the right format but is not a day.
// JavaScript turns 30 February into 2 March: if the date we get back is different, it did not exist.
function isRealDate(text) {
  if (typeof text !== 'string' || !DATE_PATTERN.test(text)) return false;
  return toDateString(new Date(`${text}T00:00`)) === text;
}

// Date object -> 'YYYY-MM-DD' in LOCAL time (toISOString() would use UTC and can shift the day).
function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function todayString() {
  return toDateString(new Date());
}

// 'YYYY-MM-DD' + n days -> 'YYYY-MM-DD'
function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00`);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

// How many hours from now until this date + time (negative if it's in the past).
function hoursUntil(dateString, time) {
  return (new Date(`${dateString}T${time}`) - new Date()) / (1000 * 60 * 60);
}

// ---------- Filters for documents with a date and an end time (exams, reservations) ----------
// Not finished yet: a later day, or today with an end time still to come.
function upcomingFilter() {
  const now = new Date();
  const today = toDateString(now);
  const time = toTime(now.getHours() * 60 + now.getMinutes());
  return { $or: [{ date: { $gt: today } }, { date: today, end: { $gt: time } }] };
}

// Finished: the exact opposite.
function pastFilter() {
  return { $nor: [upcomingFilter()] };
}

// Sorts a list by date then start time, soonest first:  list.sort(byDateTime)
function byDateTime(a, b) {
  return `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
}

// '09:30' -> 570 (minutes since midnight) and back.
function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function toTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

// '10:00' + 15 -> '10:15'
function addMinutes(time, minutes) {
  return toTime(toMinutes(time) + minutes);
}

// '10:00'-'11:00' every 15 min -> ['10:00', '10:15', '10:30', '10:45'] (start of each slot)
function splitIntoSlots(start, end, minutes) {
  const slots = [];
  for (let t = toMinutes(start); t + minutes <= toMinutes(end); t += minutes) {
    slots.push(toTime(t));
  }
  return slots;
}

// Day of the week of a date: 0 = Sunday ... 6 = Saturday
function weekdayOf(dateString) {
  return new Date(`${dateString}T00:00`).getDay();
}

// '2026-11-23' -> 'Mon 23 Nov' (used in notification messages)
function formatDay(dateString) {
  return new Date(`${dateString}T00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

module.exports = {
  RULES,
  OPENING,
  TIME_PATTERN,
  isRealDate,
  toDateString,
  todayString,
  addDays,
  hoursUntil,
  upcomingFilter,
  pastFilter,
  byDateTime,
  addMinutes,
  splitIntoSlots,
  weekdayOf,
  formatDay,
};
