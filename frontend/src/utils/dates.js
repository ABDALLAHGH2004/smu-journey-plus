// dates.js
// Every date and time helper of the app, with plain JavaScript Date (no library).
// The formats used everywhere (pages, services, API, MongoDB):
//   date: 'YYYY-MM-DD'  (same as <input type="date">)
//   time: 'HH:MM'       (same as <input type="time">)
// Because the biggest unit comes first, these texts can be compared directly: '2026-11-23' < '2026-12-01'.

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Short day names for the calendar header. Our calendar weeks start on Monday.
export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ---------- Making and moving dates ----------

// Date object -> 'YYYY-MM-DD' in LOCAL time (toISOString() would use UTC and can shift the day).
export function toDateString(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayString() {
  return toDateString(new Date());
}

// '2026-11-23' + '10:15' -> Date object (local time)
export function toDateTime(dateString, time) {
  return new Date(`${dateString}T${time}`);
}

// A new Date "days" days after "date" (days can be negative).
export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

// '10:00' + 15 -> '10:15'
export function addMinutes(time, minutes) {
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

// How many hours from now until this date + time (negative if it's in the past).
export function hoursUntil(dateString, time) {
  return (toDateTime(dateString, time) - new Date()) / (1000 * 60 * 60);
}

// Day of the week of a date: 0 = Sunday ... 6 = Saturday
export function weekdayOf(dateString) {
  return toDateTime(dateString, '00:00').getDay();
}

// For .sort(): soonest first. Works on anything with a date and a start time.
export function byDateTime(a, b) {
  return `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
}

// ---------- Showing dates ----------

// '2026-11-23' -> 'Mon 23 Nov'
export function formatDay(dateString) {
  return toDateTime(dateString, '00:00').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

// '2026-12-09' -> 'Wednesday 9 December 2026'
export function formatLongDay(dateString) {
  return toDateTime(dateString, '00:00').toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// '2026-11-19' -> '19 Nov 2026'   (also accepts the full date of MongoDB, '2026-11-19T10:30:00Z')
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// '2026-11-19T10:30:00Z' -> '19 Nov 2026, 11:30'
export function formatDateTime(date) {
  return new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Date of the 1st of a month -> 'December 2026'
export function formatMonth(date) {
  return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

// ---------- Semesters ----------
// We use two semesters per year:
//   Fall   = September -> January (January still belongs to the Fall of the year before)
//   Spring = February  -> August
// A semester is an object { season: 'Fall' | 'Spring', year: 2026 }.

export function getSemesterOf(date) {
  const month = date.getMonth(); // 0 = January ... 11 = December
  if (month === 0) return { season: 'Fall', year: date.getFullYear() - 1 };
  if (month >= 8) return { season: 'Fall', year: date.getFullYear() };
  return { season: 'Spring', year: date.getFullYear() };
}

// The semester after this one: Fall 2026 -> Spring 2027 -> Fall 2027 ...
export function nextSemester(semester) {
  return semester.season === 'Fall'
    ? { season: 'Spring', year: semester.year + 1 }
    : { season: 'Fall', year: semester.year };
}

// { season: 'Spring', year: 2028 } -> 'Spring 2028'
export function semesterLabel(semester) {
  return `${semester.season} ${semester.year}`;
}
