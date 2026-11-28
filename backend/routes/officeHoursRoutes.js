// routes/officeHoursRoutes.js  -> /api/office-hours  (Module 2 – Office hours)
// Order matters: the fixed paths (/mine, /availability...) are declared before '/:id/...'.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/officeHoursController');

const router = express.Router();
router.use(auth);

const student = requireRole('student');
const professor = requireRole('professor');

// Student
router.post('/', student, c.bookSlot); //                          book a slot
router.get('/mine', student, c.myBookings); //                     my bookings

// Professor
router.get('/meetings', professor, c.myMeetings); //               my meetings
router.get('/availability', professor, c.getAvailability); //      my weekly hours + days off
router.put('/availability', professor, c.saveAvailability); //     replace my weekly hours
router.post('/days-off', professor, c.addDayOff); //               add a day off (cancels that day)
router.delete('/days-off/:date', professor, c.removeDayOff); //    remove a day off
router.patch('/:id/status', professor, c.setMeetingStatus); //     done / no-show

// Student or professor of the meeting (checked in the controller)
router.patch('/:id/cancel', c.cancelBooking);

module.exports = router;
