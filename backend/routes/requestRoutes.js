// routes/requestRoutes.js  -> /api/requests  (Module 3 – Document requests)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/requestController');

const router = express.Router();
router.use(auth);

const student = requireRole('student');
const admin = requireRole('admin');

router.post('/', student, c.createRequest); //               ask for a document
router.get('/mine', student, c.myRequests); //               my requests + timeline
router.patch('/:id/cancel', student, c.cancelRequest); //    cancel (pending only)
router.get('/:id', c.getRequest); //                        its student or an admin (checked in the controller)
router.get('/', admin, c.listRequests); //                   queue: ?status&type&search
router.patch('/:id/status', admin, c.changeStatus); //       next status (+ note / reason)

module.exports = router;
