// progressSeed.js  (Module 4 – Academic Progress)
// Fake data for exams and degree progress. Imported by src/services/seed.js, which writes
// it to localStorage on the first run. Exam dates are computed from today, so there are
// always past AND upcoming exams, whatever day the demo runs.
// Users (from seed.js): u1 Abdallah, u2 Souha (students), u3 Dr. Sami Ben Ali,
// u5 Dr. Leila Mansour, u6 Dr. Karim Haddad (professors).

import { toDateString, addDays } from '../utils/dates';

// 'YYYY-MM-DD' of the day "n" days from today (n < 0 = in the past).
const daysFromToday = (n) => toDateString(addDays(new Date(), n));

// ---------- Exams ----------
// One record = one exam session of a course.
// type: 'midterm' | 'final' | 'makeup'
// seats: the seat of each student who takes the exam ({ studentId: seat }).
// The course name and professor are NOT repeated here: the service finds them in the
// courses collection with courseCode.
// The finals use the same days, rooms and seats as course.finalExam in seed.js.
export const examsSeed = [
  // Midterms: already done (shown greyed out)
  { id: 'ex1', courseCode: 'CS210', type: 'midterm', date: daysFromToday(-32), start: '09:00', end: '11:00', room: 'Amphi A', seats: { u1: 'A-14', u2: 'A-15' } },
  { id: 'ex2', courseCode: 'CS324', type: 'midterm', date: daysFromToday(-30), start: '13:00', end: '15:00', room: 'Lab 2', seats: { u1: '07', u2: '08' } },
  { id: 'ex3', courseCode: 'CS331', type: 'midterm', date: daysFromToday(-29), start: '09:00', end: '11:00', room: 'Amphi B', seats: { u1: 'B-22', u2: 'B-23' } },
  { id: 'ex4', courseCode: 'MATH348', type: 'midterm', date: daysFromToday(-26), start: '09:00', end: '11:00', room: 'Amphi A', seats: { u1: 'A-03', u2: 'A-04' } },

  // Makeup: only Abdallah takes it. It is soon, so the countdown is short in the demo.
  { id: 'ex5', courseCode: 'CS331', type: 'makeup', date: daysFromToday(3), start: '10:00', end: '11:30', room: 'Room 204', seats: { u1: '05' } },

  // Finals
  { id: 'ex6', courseCode: 'CS210', type: 'final', date: daysFromToday(12), start: '09:00', end: '11:00', room: 'Amphi A', seats: { u1: 'A-14', u2: 'A-15' } },
  { id: 'ex7', courseCode: 'CS324', type: 'final', date: daysFromToday(14), start: '13:00', end: '15:00', room: 'Lab 2', seats: { u1: '07', u2: '08' } },
  { id: 'ex8', courseCode: 'CS331', type: 'final', date: daysFromToday(16), start: '09:00', end: '11:00', room: 'Amphi B', seats: { u1: 'B-22', u2: 'B-23' } },
  { id: 'ex9', courseCode: 'GOV101', type: 'final', date: daysFromToday(18), start: '11:00', end: '13:00', room: 'Room 105', seats: { u1: '31', u2: '32' } },
  { id: 'ex10', courseCode: 'MATH348', type: 'final', date: daysFromToday(20), start: '09:00', end: '11:00', room: 'Amphi A', seats: { u1: 'A-03', u2: 'A-04' } },
  { id: 'ex11', courseCode: 'MGMT101', type: 'final', date: daysFromToday(22), start: '14:00', end: '16:00', room: 'Room 204', seats: { u1: '12', u2: '13' } },
];

// ---------- Program: all the required courses of the degree ----------
// Computer Systems Engineering = 180 credits. The 6 courses of this semester
// (CS210, CS324, CS331, GOV101, MATH348, MGMT101 = 30 credits) are part of it.
export const programCoursesSeed = [
  // Year 1
  { code: 'MATH101', name: 'Calculus I', credits: 6 },
  { code: 'CS101', name: 'Introduction to Programming', credits: 6 },
  { code: 'PHYS101', name: 'Physics I', credits: 6 },
  { code: 'ENG101', name: 'English I', credits: 3 },
  { code: 'MATH111', name: 'Discrete Mathematics', credits: 6 },
  { code: 'MATH102', name: 'Calculus II', credits: 6 },
  { code: 'CS102', name: 'Object-Oriented Programming', credits: 6 },
  { code: 'PHYS102', name: 'Physics II', credits: 6 },
  { code: 'ENG102', name: 'English II', credits: 3 },
  { code: 'CS110', name: 'Digital Logic', credits: 3 },
  // Year 2
  { code: 'CS201', name: 'Data Structures', credits: 6 },
  { code: 'MATH201', name: 'Linear Algebra', credits: 6 },
  { code: 'EE201', name: 'Electric Circuits', credits: 6 },
  { code: 'COM201', name: 'Communication Skills', credits: 3 },
  { code: 'CS202', name: 'Algorithms', credits: 6 },
  { code: 'CS220', name: 'Computer Architecture', credits: 6 },
  { code: 'MATH220', name: 'Probability and Statistics', credits: 6 },
  { code: 'CS230', name: 'Operating Systems', credits: 6 },
  { code: 'CS240', name: 'Software Engineering', credits: 6 },
  // Year 3 (this semester)
  { code: 'CS210', name: 'System Programming', credits: 6 },
  { code: 'CS324', name: 'Web Software Development', credits: 6 },
  { code: 'CS331', name: 'Database Management Systems', credits: 6 },
  { code: 'GOV101', name: 'Governance and Citizenship', credits: 3 },
  { code: 'MATH348', name: 'Graph Theory and Application', credits: 6 },
  { code: 'MGMT101', name: 'Introduction to Management', credits: 3 },
  // Years 3 and 4 (still to do)
  { code: 'CS340', name: 'Computer Networks', credits: 6 },
  { code: 'CS350', name: 'Artificial Intelligence', credits: 6 },
  { code: 'ENT301', name: 'Entrepreneurship', credits: 3 },
  { code: 'ETH301', name: 'Engineering Ethics', credits: 3 },
  { code: 'CS410', name: 'Cloud Computing', credits: 6 },
  { code: 'CS420', name: 'Cybersecurity', credits: 6 },
  { code: 'INT400', name: 'Engineering Internship', credits: 6 },
  { code: 'CS490', name: 'Capstone Project I', credits: 6 },
  { code: 'CS491', name: 'Capstone Project II', credits: 6 },
];

// ---------- Completed courses (past semesters) with the final grade /100 ----------
// Credits add up to creditsCompleted in seed.js: Abdallah 96, Souha 102.
// Name and credits come from programCourses (found with the code).

// Small helper: one line per course = [code, semester, Abdallah's grade, Souha's grade]
const pastGrades = [
  ['MATH101', 'Fall 2024', 74, 88],
  ['CS101', 'Fall 2024', 91, 94],
  ['PHYS101', 'Fall 2024', 68, 79],
  ['ENG101', 'Fall 2024', 85, 90],
  ['MATH111', 'Fall 2024', 77, 83],
  ['MATH102', 'Spring 2025', 66, 81],
  ['CS102', 'Spring 2025', 88, 92],
  ['PHYS102', 'Spring 2025', 71, 75],
  ['ENG102', 'Spring 2025', 82, 89],
  ['CS110', 'Spring 2025', 79, 86],
  ['CS201', 'Fall 2025', 84, 90],
  ['MATH201', 'Fall 2025', 47, 78], // Abdallah 47: passed (D-) but no full credit
  ['EE201', 'Fall 2025', 70, 74],
  ['COM201', 'Fall 2025', 87, 93],
  ['CS202', 'Spring 2026', 81, 87],
  ['CS220', 'Spring 2026', 76, 80],
  ['MATH220', 'Spring 2026', 69, 84],
  ['CS230', 'Spring 2026', 80, 85],
];

export const completedCoursesSeed = [
  // Abdallah (u1): 96 credits
  ...pastGrades.map(([code, semester, grade]) => ({ studentId: 'u1', code, semester, grade })),
  // Souha (u2): the same courses + Software Engineering = 102 credits
  ...pastGrades.map(([code, semester, , grade]) => ({ studentId: 'u2', code, semester, grade })),
  { studentId: 'u2', code: 'CS240', semester: 'Spring 2026', grade: 91 },
];
