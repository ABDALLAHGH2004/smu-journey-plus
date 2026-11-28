// controllers/enrollmentController.js
// GET /api/enrollments/me   (student): my courses this semester. Each one has the course
// (code, name, credits, professor), its grade components with their WEIGHT and MY SCORE,
// my absences and my current average (see utils/courseView.js).
// The front end runs the final exam calculator on this data.

const Enrollment = require('../models/Enrollment');
const { studentCourses } = require('../utils/courseView');

async function myEnrollments(req, res) {
  res.json({ courses: await studentCourses(Enrollment, req.user._id) });
}

module.exports = { myEnrollments };
