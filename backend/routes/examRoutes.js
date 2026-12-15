// routes/examRoutes.js  -> /api/exams  (Module 4 – Exams)
// Fixed paths (/mine, /teaching) come before '/:id/...'.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/examController');

const router = express.Router();
router.use(auth);

const admin = requireRole('admin');

router.get('/mine', requireRole('student'), c.myExams); //            my exams + seat
router.get('/teaching', requireRole('professor'), c.teachingExams); // exams of my courses
router.get('/', admin, c.listExams);
router.post('/', admin, c.createExam);
router.get('/:id', c.getExam); //                                   who may see it: checked in the controller
router.delete('/:id', admin, c.deleteExam);
router.get('/:id/seats', requireRole('admin', 'professor'), c.listSeats);
router.post('/:id/auto-seats', admin, c.autoAssignSeats);

module.exports = router;
