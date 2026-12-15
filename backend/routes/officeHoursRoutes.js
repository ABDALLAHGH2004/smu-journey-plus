// routes/officeHoursRoutes.js  -> /api/office-hours  (Module 2 – Office hours)
// Order matters: the fixed paths (/mine, /availability...) are declared before '/:id',
// otherwise Express would take "mine" for an id.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, integer, date, time, id, list } = require('../utils/fields');
const c = require('../controllers/officeHoursController');

const router = express.Router();
router.use(auth);

const student = requireRole('student');
const professor = requireRole('professor');
const REASONS = ['course_question', 'grades', 'project', 'other'];

// What the meeting is about. optional = true for an edit: only the fields sent are changed.
const topicRules = (optional) => ({
  course: text({ required: optional ? undefined : 'Choose a course.', max: 120, label: 'Course' }),
  reason: oneOf(REASONS, { message: 'Unknown reason.', optional: true }),
  message: text({ max: 300, label: 'Message' }),
});
const bookingRules = {
  professorId: id({ message: 'Choose a professor.' }),
  date: date({ message: 'Choose a date and a time.' }),
  start: time({ message: 'Choose a date and a time.' }),
  ...topicRules(false),
};
const changeRules = {
  ...topicRules(true),
  status: oneOf(['cancelled', 'done', 'no_show'], { message: 'Unknown status.', optional: true }),
  cancelReason: text({ max: 200, label: 'Reason' }),
};
const rowRules = {
  day: integer({ min: 0, max: 6, message: 'Each row needs a day of the week.' }), // 0 = Sunday
  start: time({ message: 'Each row needs a start time.' }),
  end: time({ message: 'Each row needs an end time.' }),
};
const availabilityRules = {
  office: text({ max: 30, label: 'Office' }),
  rows: list(rowRules, { max: 30, message: 'Send the list of weekly hours (30 rows at most).' }),
};
const dayOffRules = {
  date: date({ message: 'Choose a date.' }),
  reason: text({ max: 100, label: 'Reason' }),
};

// Student
router.post('/', student, validate(bookingRules), c.bookSlot); //                      book a slot
router.get('/mine', student, c.myBookings); //                                         my bookings

// Professor
router.get('/meetings', professor, c.myMeetings); //                                   my meetings
router.get('/availability', professor, c.getAvailability); //                          my weekly hours + days off
router.put('/availability', professor, validate(availabilityRules), c.saveAvailability); // replace my weekly hours
router.post('/days-off', professor, validate(dayOffRules), c.addDayOff); //            add a day off (cancels that day)
router.delete('/days-off/:date', professor, c.removeDayOff); //                        remove a day off

// One meeting: its student or its professor (checked in the controller)
router.get('/:id', c.getBooking);
router.patch('/:id', validate(changeRules), c.updateBooking); //                       cancel, done / no-show, or edit
router.delete('/:id', c.deleteBooking); //                                             closed only

module.exports = router;
