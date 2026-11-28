// routes/professorCourseRoutes.js  -> /api/professor  ("My courses": grades and absences)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/professorCourseController');

const router = express.Router();
router.use(auth, requireRole('professor'));

router.get('/courses', c.myCourses); //                          my courses + their students
router.put('/enrollments/:id/scores', c.saveScores); //          { scores: [{ name, score }] }
router.patch('/enrollments/:id/absences', c.changeAbsences); //  { change: 1 | -1 }

module.exports = router;
