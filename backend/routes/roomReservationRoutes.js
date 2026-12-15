// routes/roomReservationRoutes.js  -> /api/room-reservations  (Module 2 – Rooms)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, integer, date, time, id } = require('../utils/fields');
const c = require('../controllers/roomController');

const router = express.Router();
router.use(auth);

// optional = true for an edit: only the fields sent are changed.
const useRules = (optional) => ({
  purpose: text({ required: optional ? undefined : 'Please give the purpose of the reservation.', max: 100, label: 'Purpose' }),
  people: integer({ min: 1, max: 1000, message: 'Give the number of people.', optional }), // capacity: in the controller
});
const bookingRules = {
  roomId: id({ message: 'Choose a room.' }),
  date: date({ message: 'Choose a valid date.' }),
  start: time({ message: 'Choose an hour.' }),
  ...useRules(false),
};
const changeRules = {
  ...useRules(true),
  status: oneOf(['cancelled'], { message: 'The only possible change is "cancelled".', optional: true }),
};

router.get('/', requireRole('admin'), c.allReservations); //          everyone's: ?page&upcoming
router.post('/', validate(bookingRules), c.bookRoom); //              book an hour (any role)
router.get('/mine', c.myReservations); //                             ?page&upcoming

// The owner or an admin (checked in the controller)
router.get('/:id', c.getReservation);
router.patch('/:id', validate(changeRules), c.updateReservation); //  cancel, or edit
router.delete('/:id', c.deleteReservation); //                        cancelled or finished only

module.exports = router;
