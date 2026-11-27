// courseService.js
// Courses, grades and absences of a student.
// Shared by module 3 (Requests & Absences) and module 4 (Academic Progress).

// '.js' at the end so checkCalculator.js can also load this file with plain node.
import { readCollection, writeCollection, fakeDelay } from './storage.js';

// ======================= MedTech grading rule =======================
// A course grade (out of 100) has 3 possible outcomes:
//   below 45        -> FAIL: the course is not passed.
//   45 to 49.9      -> PASSED, but WITHOUT full credit.
//   50 and above    -> PASSED WITH FULL CREDIT.
// Every page uses these two constants (never a hard-coded number), so they always agree.
export const PASS_GRADE = 45;
export const FULL_CREDIT_GRADE = 50;

// Letter scale (out of 100). TEMPORARY until we get MedTech's official table:
// A to D+ are the usual US scale, then D = full credit (50), D- = passed (45), F = fail.
// Ordered from highest to lowest: the first line where score >= min is the letter.
export const GRADE_SCALE = [
  { letter: 'A', min: 93 },
  { letter: 'A-', min: 90 },
  { letter: 'B+', min: 87 },
  { letter: 'B', min: 83 },
  { letter: 'B-', min: 80 },
  { letter: 'C+', min: 77 },
  { letter: 'C', min: 73 },
  { letter: 'C-', min: 70 },
  { letter: 'D+', min: 67 },
  { letter: 'D', min: FULL_CREDIT_GRADE }, // 50: passed with full credit
  { letter: 'D-', min: PASS_GRADE }, // 45: passed, no full credit
  { letter: 'F', min: 0 },
];

// Pure helper (not async): 85 -> 'B'
export function getLetterGrade(score) {
  const line = GRADE_SCALE.find((g) => score >= g.min);
  return line ? line.letter : 'F';
}

// Pure helper: the outcome of a course grade under the MedTech rule.
//   44.9 -> 'fail'    45 -> 'passed' (no full credit)    50 -> 'full' (full credit)
export function getGradeStatus(score) {
  if (score >= FULL_CREDIT_GRADE) return 'full';
  if (score >= PASS_GRADE) return 'passed';
  return 'fail';
}

// Text for each outcome (What-if, degree progress...).
export const GRADE_STATUS_LABELS = {
  fail: 'Fail',
  passed: 'Passed, no full credit',
  full: 'Full credit',
};

// Pure helper: weighted average of the components that already have a score.
// Example: quizzes 80 (20%) + midterm 70 (30%) -> (80*20 + 70*30) / 50 = 74
// Returns null if nothing is graded yet.
export function getCurrentAverage(course) {
  const graded = course.components.filter((c) => c.score !== null);
  const totalWeight = graded.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight === 0) return null;
  const points = graded.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round((points / totalWeight) * 10) / 10;
}

// All courses of one student.
export async function getCoursesByStudent(studentId) {
  await fakeDelay();
  return readCollection('courses').filter((c) => c.studentId === studentId);
}

// All courses of all students (used by the admin, e.g. to show the course of a justification).
export async function getAllCourses() {
  await fakeDelay();
  return readCollection('courses');
}

export async function getCourseById(courseId) {
  await fakeDelay();
  return readCollection('courses').find((c) => c.id === courseId) || null;
}

// Pure helper: how close a course is to the absence limit.
//   'ok'         - less than half of the allowed absences used (green)
//   'caution'    - half or more used (orange)
//   'last'       - 1 more absence and the student is eliminated (red)
//   'eliminated' - the limit is reached (red)
// The Absences page AND the dashboard alerts both use this, so they always agree.
export function getAbsenceLevel(course) {
  const left = course.maxAbsences - course.absences;
  if (left <= 0) return 'eliminated';
  if (left === 1) return 'last';
  if (course.absences >= course.maxAbsences / 2) return 'caution';
  return 'ok';
}

// Pure helper: true when the course needs a red alert ("1 more absence" or "eliminated").
export function needsAbsenceAlert(course) {
  const level = getAbsenceLevel(course);
  return level === 'last' || level === 'eliminated';
}

// Courses where the student is 1 absence (or less) away from elimination.
export async function getAbsenceAlerts(studentId) {
  const courses = await getCoursesByStudent(studentId);
  return courses.filter(needsAbsenceAlert);
}

// Change the number of absences (e.g. +1 when the professor marks one,
// -1 when the admin approves a justification).
export async function updateAbsences(courseId, newCount) {
  await fakeDelay();
  const courses = readCollection('courses');
  const updated = courses.map((c) =>
    c.id === courseId ? { ...c, absences: Math.max(0, newCount) } : c
  );
  writeCollection('courses', updated);
  return updated.find((c) => c.id === courseId);
}
