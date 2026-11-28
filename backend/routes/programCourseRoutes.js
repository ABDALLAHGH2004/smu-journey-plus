// routes/programCourseRoutes.js  -> /api/program-courses  (the curriculum, read only)

const express = require('express');
const auth = require('../middleware/auth');
const { listProgramCourses } = require('../controllers/programCourseController');

const router = express.Router();
router.get('/', auth, listProgramCourses);

module.exports = router;
