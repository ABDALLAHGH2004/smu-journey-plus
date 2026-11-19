// bookingService.js  (Module 2 – Bookings: office hours)
// All office-hours data goes through here. Pages never use localStorage directly.
//
// Collections:
//   officeHours    - one record per professor:
//                    { professorId, office, slotMinutes, weekly: [{ id, day, start, end }],
//                      exceptions: [{ date, reason }] }
//   officeBookings - { id, studentId, professorId, date, start, end, office, course, reason,
//                      message, status: 'booked' | 'cancelled' | 'done' | 'no_show',
//                      cancelReason, cancelledBy, createdAt }
//
// IMPORTANT: free slots are NOT stored. They are calculated by getFreeSlots() from the
// weekly hours, the days off and the existing bookings. So when a professor changes their
// hours, or a booking is cancelled, the free slots are automatically correct.
//
// The booking RULES are checked here, in the service, and not only in the page:
// a real backend must check them on the server, because anyone can bypass a web page.

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';
import { toDateString, addDays, hoursUntil, addMinutes, weekdayOf } from '../utils/dates';

// The rules, in one place.
export const RULES = {
  MIN_HOURS_BEFORE: 2, // book or cancel at least 2 hours before the slot
  MAX_UPCOMING_PER_PROFESSOR: 2, // max upcoming meetings of one student with one professor
  DAYS_AHEAD: 14, // students see the next 2 weeks
};

export const REASONS = [
  { value: 'course_question', label: 'Course question' },
  { value: 'grades', label: 'Grades' },
  { value: 'project', label: 'Project' },
  { value: 'other', label: 'Other' },
];

// '10:00'-'11:00' -> ['10:00', '10:15', '10:30', '10:45'] (start time of each slot)
export function splitIntoSlots(start, end, minutes = 15) {
  const toMinutes = (time) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };
  const toTime = (total) =>
    `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

  const slots = [];
  for (let t = toMinutes(start); t + minutes <= toMinutes(end); t += minutes) {
    slots.push(toTime(t));
  }
  return slots;
}

// ---------- Small private helpers (not exported) ----------

// The office-hours record of a professor (an "empty" one if they never set hours).
function readAvailability(professorId) {
  const record = readCollection('officeHours').find((r) => r.professorId === professorId);
  return record || { professorId, office: '', slotMinutes: 15, weekly: [], exceptions: [] };
}

// Replace (or add) the office-hours record of one professor.
function writeAvailability(record) {
  const others = readCollection('officeHours').filter((r) => r.professorId !== record.professorId);
  writeCollection('officeHours', [...others, record]);
}

// A booking that is still active and not in the past (also used by pages to split upcoming / past).
export function isUpcoming(booking) {
  return booking.status === 'booked' && hoursUntil(booking.date, booking.end) > 0;
}

// All slot start times of a professor on one date, BEFORE removing bookings.
// Empty if it's a day off. Sorted, without duplicates (in case two rows overlap).
function slotsOnDate(availability, date) {
  if (availability.exceptions.some((e) => e.date === date)) return [];
  const rows = availability.weekly.filter((row) => row.day === weekdayOf(date));
  const starts = rows.flatMap((row) => splitIntoSlots(row.start, row.end, availability.slotMinutes));
  return [...new Set(starts)].sort(); // Set removes duplicates
}

// ---------- Availability (professor) ----------

export async function getAvailability(professorId) {
  await fakeDelay();
  return readAvailability(professorId);
}

// All records (used to show each professor's office in the list).
export async function getAllAvailability() {
  await fakeDelay();
  return readCollection('officeHours');
}

// rows: [{ id, day, start, end }]. Existing bookings are kept even if they are outside the new hours.
export async function saveWeeklyHours(professorId, office, rows) {
  await fakeDelay();
  for (const row of rows) {
    if (!row.start || !row.end || row.start >= row.end) {
      throw new Error('Each row needs a start time before its end time.');
    }
  }
  const record = readAvailability(professorId);
  writeAvailability({ ...record, office: office.trim(), weekly: rows });
}

// The professor is away on "date". Every booked meeting that day is cancelled.
// Returns the cancelled bookings, so the page can notify the students.
export async function addException(professorId, date, reason) {
  await fakeDelay();
  if (date < toDateString(new Date())) throw new Error('Choose today or a future date.');
  const record = readAvailability(professorId);
  if (record.exceptions.some((e) => e.date === date)) throw new Error('This date is already a day off.');

  writeAvailability({ ...record, exceptions: [...record.exceptions, { date, reason: reason.trim() }] });

  // Cancel that day's meetings.
  const cancelled = [];
  const bookings = readCollection('officeBookings').map((b) => {
    if (b.professorId === professorId && b.date === date && b.status === 'booked') {
      const updated = {
        ...b,
        status: 'cancelled',
        cancelledBy: professorId,
        cancelReason: `Professor unavailable${reason.trim() ? ': ' + reason.trim() : ''}`,
      };
      cancelled.push(updated);
      return updated;
    }
    return b;
  });
  writeCollection('officeBookings', bookings);
  return cancelled;
}

export async function removeException(professorId, date) {
  await fakeDelay();
  const record = readAvailability(professorId);
  writeAvailability({ ...record, exceptions: record.exceptions.filter((e) => e.date !== date) });
}

// ---------- Free slots (THE calculation) ----------

// Free slots of a professor for the next 2 weeks, grouped by day:
// [{ date: '2026-11-23', slots: [{ start: '10:00', end: '10:15' }, ...] }, ...]
//
// For each of the next 14 days:
//   1. take the professor's weekly rows for that day of the week (none on a day off)
//   2. split each row into 15-minute slots (splitIntoSlots)
//   3. remove the slots that already have a "booked" booking
//   4. remove the slots less than 2 hours from now (too late to book)
// Days with no free slot are not returned.
export async function getFreeSlots(professorId) {
  await fakeDelay();
  const availability = readAvailability(professorId);
  const booked = readCollection('officeBookings').filter(
    (b) => b.professorId === professorId && b.status === 'booked'
  );

  const days = [];
  for (let i = 0; i < RULES.DAYS_AHEAD; i++) {
    const date = toDateString(addDays(new Date(), i));
    const free = slotsOnDate(availability, date)
      .filter((start) => !booked.some((b) => b.date === date && b.start === start)) // step 3
      .filter((start) => hoursUntil(date, start) >= RULES.MIN_HOURS_BEFORE) // step 4
      .map((start) => ({ start, end: addMinutes(start, availability.slotMinutes) }));
    if (free.length > 0) days.push({ date, slots: free });
  }
  return days;
}

// ---------- Booking ----------

// data: { studentId, professorId, date, start, course, reason, message }
// Throws an Error with a clear message if a rule is broken.
export async function bookSlot(data) {
  await fakeDelay();
  const availability = readAvailability(data.professorId);
  // Read the bookings NOW (not the list the page loaded earlier): someone may have booked meanwhile.
  const bookings = readCollection('officeBookings');

  // Rule: at least 2 hours before.
  if (hoursUntil(data.date, data.start) < RULES.MIN_HOURS_BEFORE) {
    throw new Error(`Bookings close ${RULES.MIN_HOURS_BEFORE} hours before the slot.`);
  }
  // The slot must really be one of the professor's slots (not a day off, not outside the hours).
  if (!slotsOnDate(availability, data.date).includes(data.start)) {
    throw new Error('This slot is not available.');
  }
  // Rule: no double booking.
  const taken = bookings.some(
    (b) => b.professorId === data.professorId && b.date === data.date && b.start === data.start && b.status === 'booked'
  );
  if (taken) {
    throw new Error('Sorry, this slot was just booked by someone else.');
  }
  // Rule: max 2 upcoming meetings with the same professor.
  const upcomingWithProfessor = bookings.filter(
    (b) => b.studentId === data.studentId && b.professorId === data.professorId && isUpcoming(b)
  );
  if (upcomingWithProfessor.length >= RULES.MAX_UPCOMING_PER_PROFESSOR) {
    throw new Error(
      `You already have ${RULES.MAX_UPCOMING_PER_PROFESSOR} upcoming meetings with this professor. Cancel one first.`
    );
  }

  const booking = {
    ...data,
    id: generateId('ob'),
    end: addMinutes(data.start, availability.slotMinutes),
    office: availability.office,
    status: 'booked',
    createdAt: new Date().toISOString(),
  };
  writeCollection('officeBookings', [...bookings, booking]);
  return booking;
}

// user: the logged-in user who cancels ({ id, role }).
// - a student can cancel only up to 2 hours before
// - a professor can cancel any upcoming meeting, but must give a reason
export async function cancelBooking(bookingId, user, reason = '') {
  await fakeDelay();
  const bookings = readCollection('officeBookings');
  const booking = bookings.find((b) => b.id === bookingId);

  if (!booking || booking.status !== 'booked') throw new Error('This meeting cannot be cancelled.');
  if (user.id !== booking.studentId && user.id !== booking.professorId) {
    throw new Error('You can only cancel your own meetings.');
  }
  if (user.id === booking.studentId && hoursUntil(booking.date, booking.start) < RULES.MIN_HOURS_BEFORE) {
    throw new Error(`You can cancel only up to ${RULES.MIN_HOURS_BEFORE} hours before the meeting.`);
  }
  if (user.id === booking.professorId && !reason.trim()) {
    throw new Error('Please give a reason for the student.');
  }
  if (hoursUntil(booking.date, booking.start) <= 0) throw new Error('This meeting has already started.');

  const updated = { ...booking, status: 'cancelled', cancelledBy: user.id, cancelReason: reason.trim() };
  writeCollection('officeBookings', bookings.map((b) => (b.id === bookingId ? updated : b)));
  return updated;
}

// Professor marks a meeting as 'done' or 'no_show' (only once it has started).
export async function setMeetingStatus(bookingId, status) {
  await fakeDelay();
  const bookings = readCollection('officeBookings');
  const booking = bookings.find((b) => b.id === bookingId);
  if (hoursUntil(booking.date, booking.start) > 0) {
    throw new Error('You can mark a meeting only after it starts.');
  }
  writeCollection('officeBookings', bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)));
}

// ---------- Lists ----------

// Sorted by date then time (oldest first).
function byDateTime(a, b) {
  return `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
}

export async function getStudentBookings(studentId) {
  await fakeDelay();
  return readCollection('officeBookings').filter((b) => b.studentId === studentId).sort(byDateTime);
}

export async function getProfessorBookings(professorId) {
  await fakeDelay();
  return readCollection('officeBookings').filter((b) => b.professorId === professorId).sort(byDateTime);
}
