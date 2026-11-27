// courseService.js
// Courses, grades and absences of a student.
// Shared by module 3 (Requests & Absences) and module 4 (Academic Progress).

import { readCollection, writeCollection, fakeDelay } from './storage';

// Grade scale (out of 100). Check the official MedTech scale and adjust if needed.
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
  { letter: 'D', min: 60 },
  { letter: 'F', min: 0 },
];

// Minimum final course grade to pass (D).
export const PASSING_GRADE = 60;

// Pure helper (not async): 85 -> 'B'
export function getLetterGrade(score) {
  const line = GRADE_SCALE.find((g) => score >= g.min);
  return line ? line.letter : 'F';
}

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
