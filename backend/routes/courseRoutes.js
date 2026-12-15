// routes/courseRoutes.js  -> /api/courses  (reference data from the seed, read only)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { listCourses } = require('../controllers/courseController');
const { myCourses } = require('../controllers/professorCourseController');

const router = express.Router();
router.use(auth);

router.get('/', listCourses);
router.get('/teaching', requireRole('professor'), myCourses); // the courses I teach, with their students

module.exports = router;
