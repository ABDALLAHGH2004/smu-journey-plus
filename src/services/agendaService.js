// agendaService.js
// "Coming up": ONE list that merges exams (module 4), office-hour meetings and room
// reservations (module 2), sorted by date. Used by the dashboards and the Schedule page.
//
// Each item looks like:
//   { id, kind: 'exam' | 'meeting' | 'room', date: 'YYYY-MM-DD', start: 'HH:MM', end: 'HH:MM',
//     title: 'CS331 makeup exam', details: '10:00–11:30 · Room 204 · Seat 05',
//     short: 'CS331' (course code, person or room: used in one-line captions) }

import { getUsers } from './userService';
import { getStudentBookings, getProfessorBookings, isUpcoming } from '../modules/bookings/services/bookingService';
import { getRooms, getMyReservations, getAllReservations, isUpcomingReservation } from '../modules/bookings/services/roomService';
import { getUpcomingExams, getProfessorExams, isUpcomingExam } from '../modules/progress/services/progressService';
import { EXAM_TYPES } from '../modules/progress/constants';

// ---------- Small private helpers: one record -> one agenda item ----------

function fullName(users, id) {
  const person = users.find((u) => u.id === id);
  return person ? `${person.firstName} ${person.lastName}` : 'Unknown';
}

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

function roomItem(reservation, rooms, bookedBy) {
  const room = rooms.find((r) => r.id === reservation.roomId) || { name: 'Room', building: '' };
  const parts = [`${reservation.start}–${reservation.end}`, room.building, reservation.purpose];
  if (bookedBy) parts.push(bookedBy); // the admin also sees who booked it
  return {
    id: reservation.id,
    kind: 'room',
    date: reservation.date,
    start: reservation.start,
    end: reservation.end,
    title: `${room.name} reserved`,
    short: room.name,
    details: parts.filter(Boolean).join(' · '),
  };
}

// Soonest first.
function byDateTime(a, b) {
  return `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);
}

// ---------- Public ----------

// Everything coming up for the logged-in user, soonest first.
export async function getAgenda(user) {
  // Promise.all: run the calls at the same time and wait for all of them.
  const [users, rooms] = await Promise.all([getUsers(), getRooms()]);

  if (user.role === 'student') {
    const [exams, meetings, reservations] = await Promise.all([
      getUpcomingExams(user.id),
      getStudentBookings(user.id),
      getMyReservations(user.id),
    ]);
    return [
      ...exams.map((e) => examItem(e, `Seat ${e.seat}`)),
      ...meetings.filter(isUpcoming).map((m) => meetingItem(m, fullName(users, m.professorId))),
      ...reservations.filter(isUpcomingReservation).map((r) => roomItem(r, rooms)),
    ].sort(byDateTime);
  }

  if (user.role === 'professor') {
    const [exams, meetings, reservations] = await Promise.all([
      getProfessorExams(user.id),
      getProfessorBookings(user.id),
      getMyReservations(user.id),
    ]);
    return [
      ...exams.filter(isUpcomingExam).map((e) => examItem(e, `${e.studentCount} students`)),
      ...meetings.filter(isUpcoming).map((m) => meetingItem(m, fullName(users, m.studentId))),
      ...reservations.filter(isUpcomingReservation).map((r) => roomItem(r, rooms)),
    ].sort(byDateTime);
  }

  // Admin: every upcoming room reservation on campus, with who booked it.
  const reservations = await getAllReservations();
  return reservations
    .filter(isUpcomingReservation)
    .map((r) => roomItem(r, rooms, fullName(users, r.userId)))
    .sort(byDateTime);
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
