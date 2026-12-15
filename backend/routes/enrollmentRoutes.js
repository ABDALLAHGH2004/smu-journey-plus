// routes/enrollmentRoutes.js  -> /api/enrollments
// An enrollment = one student in one course, with their scores and absences.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, list } = require('../utils/fields');
const { myEnrollments } = require('../controllers/enrollmentController');
const { saveScores, changeAbsences } = require('../controllers/professorCourseController');

const router = express.Router();
router.use(auth);

// score: '85', or '' = not graded yet. 0 to 100 is checked in the controller, with the component's name.
const scoreRules = {
  name: text({ required: 'Each score needs the name of its component.', max: 60, label: 'Component' }),
  score: (value) => (value === undefined || value === null ? '' : String(value).trim()),
};
const professor = requireRole('professor'); // and only for THEIR courses: checked in the controller

router.get('/me', requireRole('student'), myEnrollments);
router.put('/:id/scores', professor, validate({ scores: list(scoreRules, { max: 20, message: 'Send the list of scores.' }) }), saveScores);
router.patch('/:id/absences', professor, validate({ change: oneOf([1, -1], { message: 'change must be 1 or -1.' }) }), changeAbsences);

module.exports = router;
