// courseService.js
// Courses, grades and absences. Shared by module 3 (Requests & Absences), module 4
// (Academic Progress), the dashboards and the professor's "My courses" page.
//
// A student's course (from GET /api/enrollments/me) looks like:
//   { id (the enrollment), courseId, code, name, credits, professor, professorId,
//     absences, maxAbsences, average,
//     components: [{ name: 'Midterm', weight: 30, score: 71 }, ...] }   score null = not graded yet
//
// The grading rule (PASS_GRADE 45, FULL_CREDIT_GRADE 50, the letter scale) comes from the
// server (services/config.js), so the pages and the server always use the same numbers.

// '.js' at the end so checkCalculator.js can also load this file with plain node.
import { api } from './api.js';
import { PASS_GRADE, FULL_CREDIT_GRADE, GRADE_SCALE } from './config.js';

// Re-exported so the pages can keep importing them from here.
export { PASS_GRADE, FULL_CREDIT_GRADE, GRADE_SCALE };

// ======================= Pure helpers (no data, no server) =======================

// 85 -> 'B' (the first line of the scale where score >= min)
export function getLetterGrade(score) {
  const line = GRADE_SCALE.find((g) => score >= g.min);
  return line ? line.letter : 'F';
}

// The outcome of a course grade under the MedTech rule:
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

// Weighted average of the components that already have a score (same formula as the server,
// backend/utils/grades.js). quizzes 80 (20%) + midterm 70 (30%) -> (80*20 + 70*30) / 50 = 74
// null if nothing is graded yet.
export function getCurrentAverage(course) {
  const graded = course.components.filter((c) => c.score !== null);
  const totalWeight = graded.reduce((sum, c) => sum + c.weight, 0);
  if (totalWeight === 0) return null;
  const points = graded.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round((points / totalWeight) * 10) / 10;
}

// true when every component (the final too) has a score: the course grade is final.
export function isFullyGraded(course) {
  return course.components.every((c) => c.score !== null);
}

// How close a course is to the absence limit:
//   'ok'         - less than half of the allowed absences used (green)
//   'caution'    - half or more used (orange)
//   'last'       - 1 more absence and the student is eliminated (red)
//   'eliminated' - the limit is reached (red)
// The Absences page, the dashboards AND the server (utils/grades.js) use the same levels.
export function getAbsenceLevel(course) {
  const left = course.maxAbsences - course.absences;
  if (left <= 0) return 'eliminated';
  if (left === 1) return 'last';
  if (course.absences >= course.maxAbsences / 2) return 'caution';
  return 'ok';
}

// true when the course needs a red alert ("1 more absence" or "eliminated").
export function needsAbsenceAlert(course) {
  const level = getAbsenceLevel(course);
  return level === 'last' || level === 'eliminated';
}

// ======================= Student =======================

// My courses this semester, with my scores and absences (sorted by code).
export async function getMyCourses() {
  const { courses } = await api.get('/enrollments/me');
  return courses;
}

// Courses where I am 1 absence (or less) away from elimination.
export async function getAbsenceAlerts() {
  const courses = await getMyCourses();
  return courses.filter(needsAbsenceAlert);
}

// ======================= Professor ("My courses" page) =======================

// The courses I teach, each with its students:
// [{ id, code, name, components, maxAbsences,
//    students: [{ id (enrollment), student: { firstName, lastName, email }, scores, absences, average }] }]
export async function getTeachingCourses() {
  const { courses } = await api.get('/professor/courses');
  return courses;
}

// scores: [{ name: 'Midterm', score: 71 }] (score '' or null = not graded).
// The server checks 0–100 and notifies the student. -> { enrollment, average }
export async function saveScores(enrollmentId, scores) {
  return api.put(`/professor/enrollments/${enrollmentId}/scores`, { scores });
}

// change: +1 (record an absence, the student is notified) or -1 (correct a mistake).
export async function changeAbsences(enrollmentId, change) {
  const { enrollment } = await api.patch(`/professor/enrollments/${enrollmentId}/absences`, { change });
  return enrollment;
}
