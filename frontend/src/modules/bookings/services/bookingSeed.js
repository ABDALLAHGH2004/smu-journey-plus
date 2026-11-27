// bookingSeed.js  (Module 2 – Bookings)
// Fake data for office hours and rooms. Imported by src/services/seed.js, which writes
// it to localStorage on the first run. Dates are computed from today so the demo
// always has upcoming meetings.
// Users (from seed.js): u1 Abdallah, u2 Souha (students), u3 Dr. Sami Ben Ali,
// u5 Dr. Leila Mansour, u6 Dr. Karim Haddad (professors), u4 Admin.

import { toDateString, addDays } from '../utils/dates';

// Date of the next given weekday (0 = Sunday ... 6 = Saturday), 1 to 7 days from today.
function nextWeekday(weekday) {
  const today = new Date();
  let diff = (weekday - today.getDay() + 7) % 7;
  if (diff === 0) diff = 7; // never today
  return toDateString(addDays(today, diff));
}

// Date of the previous given weekday (1 to 7 days ago).
function previousWeekday(weekday) {
  const today = new Date();
  let diff = (today.getDay() - weekday + 7) % 7;
  if (diff === 0) diff = 7;
  return toDateString(addDays(today, -diff));
}

const daysFromToday = (n) => toDateString(addDays(new Date(), n));

// ---------- Office hours: one record per professor ----------
// weekly: free hours every week. day: 0 = Sunday ... 6 = Saturday.
// exceptions: dates when the professor is away (no slots that day).
export const officeHoursSeed = [
  {
    professorId: 'u3',
    office: 'D-215',
    slotMinutes: 15,
    weekly: [
      { id: 'w1', day: 1, start: '10:00', end: '12:00' },
      { id: 'w2', day: 2, start: '14:00', end: '16:00' },
      { id: 'w3', day: 4, start: '10:00', end: '11:00' },
    ],
    exceptions: [{ date: nextWeekday(4), reason: 'Conference' }], // next Thursday
  },
  {
    professorId: 'u5',
    office: 'C-104',
    slotMinutes: 15,
    weekly: [
      { id: 'w4', day: 3, start: '09:00', end: '11:00' },
      { id: 'w5', day: 5, start: '13:00', end: '14:00' },
    ],
    exceptions: [{ date: nextWeekday(5), reason: 'Exam supervision' }], // next Friday
  },
  {
    professorId: 'u6',
    office: 'B-012',
    slotMinutes: 15,
    weekly: [{ id: 'w6', day: 2, start: '09:00', end: '10:30' }],
    exceptions: [],
  },
];

// ---------- Office hour bookings ----------
export const officeBookingsSeed = [
  {
    id: 'ob1',
    studentId: 'u1',
    professorId: 'u3',
    date: nextWeekday(1),
    start: '10:15',
    end: '10:30',
    office: 'D-215',
    course: 'CS324 – Web Software Development',
    reason: 'project',
    message: 'Questions about the project folder structure.',
    status: 'booked',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ob2',
    studentId: 'u2',
    professorId: 'u3',
    date: nextWeekday(2),
    start: '14:00',
    end: '14:15',
    office: 'D-215',
    course: 'CS210 – System Programming',
    reason: 'grades',
    message: '',
    status: 'booked',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ob3',
    studentId: 'u1',
    professorId: 'u5',
    date: nextWeekday(3),
    start: '09:30',
    end: '09:45',
    office: 'C-104',
    course: 'CS331 – Database Management Systems',
    reason: 'course_question',
    message: 'Normalization exercise 4.',
    status: 'booked',
    createdAt: new Date().toISOString(),
  },
  {
    // In the past and still "booked": the professor can mark it Done or No-show.
    id: 'ob4',
    studentId: 'u2',
    professorId: 'u3',
    date: previousWeekday(1),
    start: '10:30',
    end: '10:45',
    office: 'D-215',
    course: 'CS324 – Web Software Development',
    reason: 'course_question',
    message: 'React hooks.',
    status: 'booked',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'ob5',
    studentId: 'u1',
    professorId: 'u3',
    date: previousWeekday(2),
    start: '14:30',
    end: '14:45',
    office: 'D-215',
    course: 'CS210 – System Programming',
    reason: 'grades',
    message: '',
    status: 'done',
    createdAt: new Date().toISOString(),
  },
];

// ---------- Rooms ----------
// type: 'lab' | 'club' | 'amphitheater'
export const roomsSeed = [
  { id: 'r1', name: 'Lab 1', type: 'lab', capacity: 30, building: 'Building A', equipment: ['30 PCs', 'Projector'] },
  { id: 'r2', name: 'Lab 2', type: 'lab', capacity: 24, building: 'Building A', equipment: ['24 PCs', 'Projector', 'Whiteboard'] },
  { id: 'r3', name: 'Club Room 1', type: 'club', capacity: 15, building: 'Student Center', equipment: ['TV screen', 'Whiteboard'] },
  { id: 'r4', name: 'Club Room 2', type: 'club', capacity: 12, building: 'Student Center', equipment: ['Whiteboard'] },
  { id: 'r5', name: 'Amphitheater A', type: 'amphitheater', capacity: 200, building: 'Main Building', equipment: ['Projector', 'Microphones', 'Sound system'] },
  { id: 'r6', name: 'Amphitheater B', type: 'amphitheater', capacity: 120, building: 'Main Building', equipment: ['Projector', 'Microphone'] },
];

// ---------- Room reservations ----------
export const roomReservationsSeed = [
  { id: 'rr1', roomId: 'r2', userId: 'u3', date: daysFromToday(1), start: '10:00', end: '11:00', purpose: 'CS324 extra lab session', people: 20, status: 'booked', createdAt: new Date().toISOString() },
  { id: 'rr2', roomId: 'r3', userId: 'u2', date: daysFromToday(1), start: '16:00', end: '17:00', purpose: 'Robotics club meeting', people: 10, status: 'booked', createdAt: new Date().toISOString() },
  { id: 'rr3', roomId: 'r5', userId: 'u4', date: daysFromToday(2), start: '09:00', end: '10:00', purpose: 'Orientation talk', people: 150, status: 'booked', createdAt: new Date().toISOString() },
  { id: 'rr4', roomId: 'r1', userId: 'u1', date: daysFromToday(3), start: '14:00', end: '15:00', purpose: 'Project team work', people: 4, status: 'booked', createdAt: new Date().toISOString() },
];
