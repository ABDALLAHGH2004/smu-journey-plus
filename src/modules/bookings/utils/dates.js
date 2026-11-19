// dates.js  (Module 2 – Bookings)
// Small date/time helpers with plain JavaScript Date (no library).
// Formats used everywhere in this module:
//   date: 'YYYY-MM-DD'  (same as <input type="date">)
//   time: 'HH:MM'       (same as <input type="time">)

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Date object -> 'YYYY-MM-DD' in LOCAL time (toISOString() would use UTC and can shift the day).
export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayString() {
  return toDateString(new Date());
}

// A new Date "days" days after "date" (days can be negative).
export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

// '2026-11-23' + '10:15' -> Date object (local time)
export function toDateTime(dateString, time) {
  return new Date(`${dateString}T${time}`);
}

// How many hours from now until this date + time (negative if it's in the past).
export function hoursUntil(dateString, time) {
  return (toDateTime(dateString, time) - new Date()) / (1000 * 60 * 60);
}

// '10:00' + 15 -> '10:15'
export function addMinutes(time, minutes) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// '2026-11-23' -> 'Mon 23 Nov'
export function formatDay(dateString) {
  return toDateTime(dateString, '00:00').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

// '2026-11-20' -> 'Friday 20 Nov'
export function formatLongDay(dateString) {
  return toDateTime(dateString, '00:00').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

// Day of the week of a date: 0 = Sunday ... 6 = Saturday
export function weekdayOf(dateString) {
  return toDateTime(dateString, '00:00').getDay();
}
