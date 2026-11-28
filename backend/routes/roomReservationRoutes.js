// routes/roomReservationRoutes.js  -> /api/room-reservations  (Module 2 – Rooms)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/roomController');

const router = express.Router();
router.use(auth);

router.post('/', c.bookRoom); //                               book an hour (any role)
router.get('/mine', c.myReservations); //                      my reservations
router.get('/', requireRole('admin'), c.allReservations); //   admin: everyone's
router.patch('/:id/cancel', c.cancelReservation); //           owner or admin (checked in the controller)

module.exports = router;
