// bookingService.js  (Module 2 – Bookings: office hours)
// All office-hours data goes through here, to the API
// (backend/controllers/officeHoursController.js and professorController.js).
//
// IMPORTANT: free slots are NOT stored. The SERVER calculates them from the weekly hours,
// the days off and the existing bookings. The booking RULES are also checked on the server
// (a web page can always be bypassed); the numbers below are only used to show them.
//
// Booking shape used by the pages:
//   { id, studentId, professorId, studentName, professorName, date, start, end, office,
//     course, reason, message, status: 'booked' | 'cancelled' | 'done' | 'no_show', cancelReason }

import { api } from '../../../services/api';
import { BOOKING_RULES } from '../../../services/config';
import { fullName, idOf } from '../../../services/userService';
import { hoursUntil } from '../../../utils/dates';

// The rules come from the server (services/config.js): never a second copy of the numbers here.
//   MIN_HOURS_BEFORE, MAX_UPCOMING_PER_PROFESSOR, DAYS_AHEAD
export { BOOKING_RULES as RULES };

export const REASONS = [
  { value: 'course_question', label: 'Course question' },
  { value: 'grades', label: 'Grades' },
  { value: 'project', label: 'Project' },
  { value: 'other', label: 'Other' },
];

// '10:00'-'11:00' -> ['10:00', '10:15', '10:30', '10:45'] (start time of each slot)
// Used by the rooms page to list the hours.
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

// A booking that is still active and not in the past (pages split upcoming / past with it).
export function isUpcoming(booking) {
  return booking.status === 'booked' && hoursUntil(booking.date, booking.end) > 0;
}

// One API booking -> one page booking. The API sends student / professor either as an id
// or as an object with the name (when the server "populated" it).
function toBooking(b) {
  return {
    ...b,
    studentId: idOf(b.student),
    professorId: idOf(b.professor),
    studentName: typeof b.student === 'object' ? fullName(b.student) : '',
    professorName: typeof b.professor === 'object' ? fullName(b.professor) : '',
  };
}

// ---------- Lists the booking pages need ----------

// The courses of the program, with the id of their professor (for "Which course?").
// -> [{ id, code, name, credits, professorId, professorName }]
export async function getProgramCourses() {
  const { courses } = await api.get('/courses');
  return courses.map((c) => ({ ...c, professorId: idOf(c.professor), professorName: fullName(c.professor) }));
}

// ---------- Availability (professor) ----------
// The server always uses the LOGGED-IN professor: nobody can change someone else's hours.
// -> { office, slotMinutes, weekly: [{ id, day, start, end }], exceptions: [{ date, reason }] }

export async function getAvailability() {
  const { availability } = await api.get('/office-hours/availability');
  return availability;
}

// rows: [{ id, day, start, end }]. Existing bookings are kept even if they are outside the new hours.
export async function saveWeeklyHours(office, rows) {
  const { availability } = await api.put('/office-hours/availability', { office, rows });
  return availability;
}

// The professor is away on "date": the server cancels that day's meetings and notifies
// the students. Returns how many meetings were cancelled.
export async function addException(date, reason) {
  const { cancelledCount } = await api.post('/office-hours/days-off', { date, reason });
  return cancelledCount;
}

export async function removeException(date) {
  await api.del(`/office-hours/days-off/${date}`);
}

// ---------- Professor and free slots (calculated by the server) ----------

// One professor, with the courses they teach, for their page (/professors/:id).
// -> { id, firstName, lastName, email, department, office, courses: [{ id, code, name, credits }] }
export async function getProfessor(id) {
  const { professor } = await api.get(`/professors/${id}`);
  return professor;
}

// Free slots of a professor for the next 2 weeks, grouped by day:
// [{ date: '2026-11-23', slots: [{ start: '10:00', end: '10:15' }, ...] }, ...]
export async function getFreeSlots(professorId) {
  const { days } = await api.get(`/professors/${professorId}/slots`);
  return days;
}

// ---------- Booking ----------

// data: { professorId, date, start, course, reason, message }
// Throws an Error with the server's message if a rule is broken
// (slot just taken, 3rd booking with this professor, too late...).
// The server notifies the professor.
export async function bookSlot(data) {
  const { booking } = await api.post('/office-hours', data);
  return toBooking(booking);
}

// The student (up to 2 hours before) or the professor (with a reason) cancels.
// The server notifies the other person.
export async function cancelBooking(bookingId, reason = '') {
  const { booking } = await api.patch(`/office-hours/${bookingId}`, {
    status: 'cancelled',
    cancelReason: reason,
  });
  return toBooking(booking);
}

// The student corrects what an upcoming meeting is about. changes: { course, reason, message }
// (Another time = cancel and book again.)
export async function updateBooking(bookingId, changes) {
  const { booking } = await api.patch(`/office-hours/${bookingId}`, changes);
  return toBooking(booking);
}

// Only a closed meeting (cancelled, done; a no-show only by the professor).
export async function deleteBooking(bookingId) {
  await api.del(`/office-hours/${bookingId}`);
}

// Professor marks a meeting as 'done' or 'no_show' (only once it has started).
export async function setMeetingStatus(bookingId, status) {
  await api.patch(`/office-hours/${bookingId}`, { status });
}

// ---------- Lists (oldest first) ----------

// The logged-in student's bookings, with the professor's name.
export async function getStudentBookings() {
  const { bookings } = await api.get('/office-hours/mine');
  return bookings.map(toBooking);
}

// The logged-in professor's meetings, with the student's name.
export async function getProfessorBookings() {
  const { meetings } = await api.get('/office-hours/meetings');
  return meetings.map(toBooking);
}
