// routes/examRoutes.js  -> /api/exams  (Module 4 – Exams)
// The fixed paths (/mine, /teaching) come before '/:id'.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { oneOf, date, time, id } = require('../utils/fields');
const c = require('../controllers/examController');

const router = express.Router();
router.use(auth);

// optional = true for an edit: only the fields sent are changed.
const planRules = (optional) => ({
  type: oneOf(['midterm', 'final', 'makeup'], { message: 'Choose a type.', optional }),
  date: date({ message: 'Choose a valid date.', optional }),
  start: time({ message: 'Choose a start time.', optional }),
  end: time({ message: 'Choose an end time.', optional }),
  roomId: id({ message: 'Choose a room.', optional }),
});
const admin = requireRole('admin');

router.get('/mine', requireRole('student'), c.myExams); //             my exams + my seat
router.get('/teaching', requireRole('professor'), c.teachingExams); // exams of my courses
router.get('/', admin, c.listExams); //                                ?when=upcoming|past&page
router.post('/', admin, validate({ courseId: id({ message: 'Choose a course.' }), ...planRules(false) }), c.createExam);
router.get('/:id', c.getExam); //                                      who may see it: checked in the controller
router.patch('/:id', admin, validate(planRules(true)), c.updateExam);
router.delete('/:id', admin, c.deleteExam);
router.get('/:id/seats', requireRole('admin', 'professor'), c.listSeats);
router.post('/:id/seats', admin, c.assignSeats); //                    one seat per enrolled student (no body)

module.exports = router;
