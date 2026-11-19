// progressService.js  (Module 4 – Academic Progress)
// Uses the shared course data from courseService (grades, credits, final exam info).

import { getCoursesByStudent } from '../../../services/courseService';

// Example: the student's final exams, soonest first, with the number of days left.
export async function getUpcomingExams(studentId) {
  const courses = await getCoursesByStudent(studentId);
  const now = new Date();
  return courses
    .map((c) => ({
      courseCode: c.code,
      courseName: c.name,
      ...c.finalExam, // date, room, seat
      daysLeft: Math.ceil((new Date(c.finalExam.date) - now) / (1000 * 60 * 60 * 24)),
    }))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

// TODO: getRequiredFinalScore(course, targetGrade), getDegreeProgress(user)...
