// controllers/courseController.js
// GET /api/courses: the courses of the program (reference data from the seed), with their
// professor's name. Used e.g. by the office-hours booking form ("Which course?").

const Course = require('../models/Course');

async function listCourses(req, res) {
  const courses = await Course.find().sort({ code: 1 }).populate('professor', 'firstName lastName');
  res.json({ courses });
}

module.exports = { listCourses };
