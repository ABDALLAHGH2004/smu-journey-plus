// agendaService.js
// "Coming up": ONE list that merges exams (module 4), office-hour meetings and room
// reservations (module 2), sorted by date. Used by the dashboards and the Schedule page.
//
// Each item looks like:
//   { id, kind: 'exam' | 'meeting' | 'room', date: 'YYYY-MM-DD', start: 'HH:MM', end: 'HH:MM',
//     title: 'CS331 makeup exam', details: '10:00–11:30 · Room 204 · Seat 05',
//     short: 'CS331' (course code, person or room: used in one-line captions) }
//
// The names (professor, student, room, who booked) come WITH the bookings from the API,
// so this file doesn't need the list of users (a student is not allowed to read it).

import { getStudentBookings, getProfessorBookings, isUpcoming } from '../modules/bookings/services/bookingService';
import { getUpcomingReservations } from '../modules/bookings/services/roomService';
import { getUpcomingExams, getProfessorExams, isUpcomingExam } from '../modules/progress/services/progressService';
import { EXAM_TYPES } from '../modules/progress/constants';
import { byDateTime } from '../utils/dates';

// ---------- Small private helpers: one record -> one agenda item ----------

function examItem(exam, seatOrCount) {
  return {
    id: exam.id,
    kind: 'exam',
    date: exam.date,
    start: exam.start,
    end: exam.end,
    title: `${exam.courseCode} ${EXAM_TYPES[exam.type].label.toLowerCase()} exam`,
    short: exam.courseCode,
    details: `${exam.start}–${exam.end} · ${exam.room} · ${seatOrCount}`,
  };
}

// otherPersonName: the professor (for a student) or the student (for a professor)
function meetingItem(booking, otherPersonName) {
  // 'CS324 – Web Software Development' -> 'CS324'
  const courseCode = booking.course.split(' – ')[0];
  return {
    id: booking.id,
    kind: 'meeting',
    date: booking.date,
    start: booking.start,
    end: booking.end,
    title: `Office hours · ${otherPersonName}`,
    short: otherPersonName,
    details: `${booking.start}–${booking.end} · Office ${booking.office} · ${courseCode}`,
  };
}

function roomItem(reservation, bookedBy) {
  const roomName = reservation.roomName || 'Room';
  const parts = [`${reservation.start}–${reservation.end}`, reservation.roomBuilding, reservation.purpose];
  if (bookedBy) parts.push(bookedBy); // the admin also sees who booked it
  return {
    id: reservation.id,
    kind: 'room',
    date: reservation.date,
    start: reservation.start,
    end: reservation.end,
    title: `${roomName} reserved`,
    short: roomName,
    details: parts.filter(Boolean).join(' · '),
  };
}

// ---------- Public ----------

// Everything coming up for the logged-in user, soonest first.
// loadedExams: (optional) the upcoming exams, when the page already has them (the dashboards do):
//   they are not asked to the server a second time.
export async function getAgenda(user, loadedExams = null) {
  // Promise.all: run the calls at the same time and wait for all of them.
  if (user.role === 'student') {
    const [exams, meetings, reservations] = await Promise.all([
      loadedExams || getUpcomingExams(),
      getStudentBookings(),
      getUpcomingReservations(false),
    ]);
    return [
      ...exams.map((e) => examItem(e, `Seat ${e.seat}`)),
      ...meetings.filter(isUpcoming).map((m) => meetingItem(m, m.professorName)),
      ...reservations.map((r) => roomItem(r)),
    ].sort(byDateTime);
  }

  if (user.role === 'professor') {
    const [exams, meetings, reservations] = await Promise.all([
      loadedExams || getProfessorExams(),
      getProfessorBookings(),
      getUpcomingReservations(false),
    ]);
    return [
      ...exams.filter(isUpcomingExam).map((e) => examItem(e, `${e.studentCount} students`)),
      ...meetings.filter(isUpcoming).map((m) => meetingItem(m, m.studentName)),
      ...reservations.map((r) => roomItem(r)),
    ].sort(byDateTime);
  }

  // Admin: every upcoming room reservation on campus, with who booked it.
  // (The server already sends them soonest first.)
  const reservations = await getUpcomingReservations(true);
  return reservations.map((r) => roomItem(r, r.userName));
}

// Pure helper: how many items of each kind in the next "days" days.
// -> { exam: 1, meeting: 2, room: 1 }
export function countNextDays(items, days = 7) {
  const limit = new Date();
  limit.setDate(limit.getDate() + days);
  const counts = { exam: 0, meeting: 0, room: 0 };
  items
    .filter((item) => new Date(`${item.date}T${item.start}`) <= limit)
    .forEach((item) => {
      counts[item.kind] += 1;
    });
  return counts;
}
