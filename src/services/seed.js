// seed.js
// Initial fake data. It is written to localStorage the FIRST time the app runs.
// After that, the services read and write localStorage and this file is not used again.
//
// To start over with fresh data, call resetDemoData() (there's a button in the user menu),
// or bump SEED_VERSION below after you change this file.

import { readValue, writeValue, writeCollection } from './storage';
import { lostItemsSeed } from '../modules/lostfound/services/lostFoundSeed';
import {
  officeHoursSeed,
  officeBookingsSeed,
  roomsSeed,
  roomReservationsSeed,
} from '../modules/bookings/services/bookingSeed';
import { requestsSeed, justificationsSeed } from '../modules/requests/services/requestSeed';
// Module 4 – Academic Progress
import { examsSeed, programCoursesSeed, completedCoursesSeed } from '../modules/progress/services/progressSeed';
// Campus news
import { newsSeed } from '../modules/news/services/newsSeed';

const SEED_VERSION = 8; // 2: Lost & Found items, 3: Bookings + 2 professors, 4: item photos + professor name, 5: Requests & Absences, 6: exams + degree progress, 7: campus news, 8: MedTech rule (pass 45 / full credit 50) demo scores

// ---------- Users (password is "1234" for everyone) ----------
// Note: storing plain passwords is only OK because this is fake data.
// A real backend would store hashed passwords and never send them to the browser.
const users = [
  {
    id: 'u1',
    firstName: 'Abdallah',
    lastName: 'Ghalleb',
    email: 'abdallah.ghalleb@medtech.tn',
    password: '1234',
    role: 'student',
    program: 'Computer Systems Engineering',
    year: 3,
    creditsCompleted: 96,
    creditsRequired: 180,
  },
  {
    id: 'u2',
    firstName: 'Souha',
    lastName: 'Gharsalli',
    email: 'souha.gharsalli@medtech.tn',
    password: '1234',
    role: 'student',
    program: 'Computer Systems Engineering',
    year: 3,
    creditsCompleted: 102,
    creditsRequired: 180,
  },
  {
    id: 'u3',
    firstName: 'Dr. Sami',
    lastName: 'Ben Ali',
    email: 'professor@medtech.tn',
    password: '1234',
    role: 'professor',
    department: 'Computer Science',
  },
  {
    id: 'u4',
    firstName: 'Admin',
    lastName: 'Demo',
    email: 'admin@medtech.tn',
    password: '1234',
    role: 'admin',
  },
  {
    id: 'u5',
    firstName: 'Dr. Leila',
    lastName: 'Mansour',
    email: 'leila.mansour@medtech.tn',
    password: '1234',
    role: 'professor',
    department: 'Computer Science',
  },
  {
    id: 'u6',
    firstName: 'Dr. Karim',
    lastName: 'Haddad',
    email: 'karim.haddad@medtech.tn',
    password: '1234',
    role: 'professor',
    department: 'Management & Social Sciences',
  },
];

// ---------- Courses (shared by module 3 "Requests & Absences" and module 4 "Progress") ----------
// One record = one course taken by one student this semester.
// components: how the final grade is built. weight is in %, score is out of 100.
// score: null means "not graded yet" (e.g. the final exam).
// finalExam: used by the Exams page (date, room, seat).

// Small helper so we don't repeat the same course info for each student.
function makeCourse(id, studentId, info, absences, scores, finalExam) {
  return {
    id,
    studentId,
    ...info,
    absences,
    // Each component gets its score from the scores array (same order).
    components: info.components.map((component, index) => ({
      ...component,
      score: scores[index],
    })),
    finalExam,
  };
}

const CS210 = {
  code: 'CS210',
  name: 'System Programming',
  credits: 6,
  professor: 'Dr. Sami Ben Ali',
  professorId: 'u3', // id of the professor in users
  maxAbsences: 4,
  components: [
    { name: 'Quizzes', weight: 20 },
    { name: 'Midterm', weight: 30 },
    { name: 'Project', weight: 10 },
    { name: 'Final', weight: 40 },
  ],
};

const CS324 = {
  code: 'CS324',
  name: 'Web Software Development',
  credits: 6,
  professor: 'Dr. Sami Ben Ali',
  professorId: 'u3', // id of the professor in users
  maxAbsences: 4,
  components: [
    { name: 'Labs', weight: 15 },
    { name: 'Midterm', weight: 25 },
    { name: 'Project', weight: 30 },
    { name: 'Final', weight: 30 },
  ],
};

const CS331 = {
  code: 'CS331',
  name: 'Database Management Systems',
  credits: 6,
  professor: 'Dr. Leila Mansour',
  professorId: 'u5', // id of the professor in users
  maxAbsences: 4,
  // The final is worth only 30%: a weak semester can make passing impossible (demo case).
  components: [
    { name: 'Quizzes', weight: 20 },
    { name: 'Midterm', weight: 30 },
    { name: 'Project', weight: 20 },
    { name: 'Final', weight: 30 },
  ],
};

const GOV101 = {
  code: 'GOV101',
  name: 'Governance and Citizenship',
  credits: 3,
  professor: 'Dr. Karim Haddad',
  professorId: 'u6', // id of the professor in users
  maxAbsences: 3,
  components: [
    { name: 'Participation', weight: 20 },
    { name: 'Essay', weight: 30 },
    { name: 'Final', weight: 50 },
  ],
};

const MATH348 = {
  code: 'MATH348',
  name: 'Graph Theory and Application',
  credits: 6,
  professor: 'Dr. Leila Mansour',
  professorId: 'u5', // id of the professor in users
  maxAbsences: 4,
  components: [
    { name: 'Homework', weight: 20 },
    { name: 'Midterm', weight: 35 },
    { name: 'Final', weight: 45 },
  ],
};

const MGMT101 = {
  code: 'MGMT101',
  name: 'Introduction to Management',
  credits: 3,
  professor: 'Dr. Karim Haddad',
  professorId: 'u6', // id of the professor in users
  maxAbsences: 3,
  components: [
    { name: 'Quizzes', weight: 20 },
    { name: 'Case study', weight: 30 },
    { name: 'Final', weight: 50 },
  ],
};

// Returns an ISO date string "daysFromNow" days in the future at the given hour.
function futureDate(daysFromNow, hour) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

// Returns an ISO date string "hoursAgo" hours in the past.
function pastDate(hoursAgo) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

const courses = [
  // Abdallah (u1)
  // Abdallah's demo shows every case of the Final exam calculator (pass 45 / full credit 50):
  //   CS331   earned 14.4 -> can't pass any more (needs 102 / 118.7)
  //   MATH348 earned 13.7 -> both still possible (69.6 to pass, 80.7 for full credit)
  //   CS210   earned 45.4 -> already passed, needs 11.5 for full credit
  //   CS324   earned 61.8 -> pass AND full credit already reached
  //   GOV101, MGMT101     -> possible with a low score
  makeCourse('c1', 'u1', CS210, 2, [78, 71, 85, null], { date: futureDate(12, 9), room: 'Amphi A', seat: 'A-14' }),
  makeCourse('c2', 'u1', CS324, 1, [92, 84, 90, null], { date: futureDate(14, 13), room: 'Lab 2', seat: '07' }),
  makeCourse('c3', 'u1', CS331, 3, [30, 18, 15, null], { date: futureDate(16, 9), room: 'Amphi B', seat: 'B-22' }),
  makeCourse('c4', 'u1', GOV101, 0, [90, 82, null], { date: futureDate(18, 11), room: 'Room 105', seat: '31' }),
  makeCourse('c5', 'u1', MATH348, 1, [30, 22, null], { date: futureDate(20, 9), room: 'Amphi A', seat: 'A-03' }),
  makeCourse('c6', 'u1', MGMT101, 2, [88, 79, null], { date: futureDate(22, 14), room: 'Room 204', seat: '12' }),
  // Souha (u2)
  makeCourse('c7', 'u2', CS210, 0, [88, 80, 90, null], { date: futureDate(12, 9), room: 'Amphi A', seat: 'A-15' }),
  makeCourse('c8', 'u2', CS324, 2, [85, 91, 88, null], { date: futureDate(14, 13), room: 'Lab 2', seat: '08' }),
  makeCourse('c9', 'u2', CS331, 1, [79, 73, 88, null], { date: futureDate(16, 9), room: 'Amphi B', seat: 'B-23' }),
  makeCourse('c10', 'u2', GOV101, 2, [95, 87, null], { date: futureDate(18, 11), room: 'Room 105', seat: '32' }),
  makeCourse('c11', 'u2', MATH348, 3, [81, 69, null], { date: futureDate(20, 9), room: 'Amphi A', seat: 'A-04' }),
  makeCourse('c12', 'u2', MGMT101, 0, [76, 84, null], { date: futureDate(22, 14), room: 'Room 204', seat: '13' }),
];

// ---------- Notifications (2–3 per user) ----------
const notifications = [
  { id: 'n1', userId: 'u1', title: 'Absence warning', message: 'CS331: 1 more absence and you will be eliminated.', date: pastDate(2), read: false },
  { id: 'n2', userId: 'u1', title: 'Request ready', message: 'Your enrollment certificate is ready for pickup.', date: pastDate(26), read: false },
  { id: 'n3', userId: 'u1', title: 'Exam scheduled', message: 'CS210 final exam: Amphi A, seat A-14.', date: pastDate(72), read: true },
  { id: 'n4', userId: 'u2', title: 'Absence warning', message: 'MATH348: 1 more absence and you will be eliminated.', date: pastDate(5), read: false },
  { id: 'n5', userId: 'u2', title: 'Booking confirmed', message: 'Office hours with Dr. Sami Ben Ali on Thursday at 10:15.', date: pastDate(30), read: true },
  { id: 'n6', userId: 'u3', title: 'New booking', message: 'Abdallah Ghalleb booked your office hours (Tuesday 14:00).', date: pastDate(3), read: false },
  { id: 'n7', userId: 'u3', title: 'Room confirmed', message: 'Lab 2 is booked for your CS324 extra session.', date: pastDate(48), read: true },
  { id: 'n8', userId: 'u4', title: 'Pending absence proofs', message: '3 absence justifications are waiting for review.', date: pastDate(1), read: false },
  { id: 'n9', userId: 'u4', title: 'Lost item reported', message: 'A new found item was posted: black backpack (Library).', date: pastDate(8), read: false },
  { id: 'n11', userId: 'u5', title: 'New booking', message: 'Abdallah Ghalleb booked your office hours (CS331).', date: pastDate(6), read: false },
  { id: 'n12', userId: 'u5', title: 'Room confirmed', message: 'Amphitheater B is booked for your MATH348 review.', date: pastDate(60), read: true },
  { id: 'n13', userId: 'u6', title: 'Welcome', message: 'Set your weekly office hours so students can book.', date: pastDate(20), read: false },
  { id: 'n14', userId: 'u6', title: 'Exam schedule', message: 'GOV101 final exam room: Room 105.', date: pastDate(80), read: true },
  { id: 'n10', userId: 'u4', title: 'Document requests', message: 'New document requests are waiting in the queue.', date: pastDate(50), read: true },
];

// Write all the fake data. Each module can add its own collections here later
// (e.g. writeCollection('lostItems', [...])) — tell the team before editing this file.
function writeSeedData() {
  writeCollection('users', users);
  writeCollection('courses', courses);
  writeCollection('notifications', notifications);
  writeCollection('lostItems', lostItemsSeed); // Module 1 – Lost & Found
  writeCollection('officeHours', officeHoursSeed); // Module 2 – Bookings
  writeCollection('officeBookings', officeBookingsSeed);
  writeCollection('rooms', roomsSeed);
  writeCollection('roomReservations', roomReservationsSeed);
  writeCollection('requests', requestsSeed); // Module 3 – Requests & Absences
  writeCollection('absenceJustifications', justificationsSeed);
  writeCollection('exams', examsSeed); // Module 4 – Academic Progress
  writeCollection('programCourses', programCoursesSeed);
  writeCollection('completedCourses', completedCoursesSeed);
  writeCollection('news', newsSeed); // Campus news
  writeValue('seedVersion', SEED_VERSION);
}

// Called once in main.jsx when the app starts.
// Only seeds if there is no data yet (or the seed version changed).
export function seedIfNeeded() {
  if (readValue('seedVersion') !== SEED_VERSION) {
    writeSeedData();
  }
}

// Erase everything and load the original fake data again (useful before a demo).
export function resetDemoData() {
  writeSeedData();
}
