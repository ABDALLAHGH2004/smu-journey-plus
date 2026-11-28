// utils/enroll.js
// Enrolls a new student in every course of the semester: one Enrollment per course,
// every score empty (null) and 0 absences. Called by the signup.
// So a new account has its courses right away, but NO fake grades.

const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

async function enrollInAllCourses(studentId) {
  const courses = await Course.find();
  const enrollments = courses.map((course) => ({
    student: studentId,
    course: course._id,
    scores: course.components.map((component) => ({ name: component.name, score: null })),
    absences: 0,
    maxAbsences: course.maxAbsences,
  }));
  return Enrollment.insertMany(enrollments);
}

module.exports = enrollInAllCourses;
