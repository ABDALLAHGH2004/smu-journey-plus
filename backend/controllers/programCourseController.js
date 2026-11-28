// controllers/programCourseController.js
// GET /api/program-courses: the curriculum (every required course of the degree).

const ProgramCourse = require('../models/ProgramCourse');

async function listProgramCourses(req, res) {
  const courses = await ProgramCourse.find().sort({ year: 1, code: 1 });
  res.json({ courses });
}

module.exports = { listProgramCourses };
