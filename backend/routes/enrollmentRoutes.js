// routes/enrollmentRoutes.js  -> /api/enrollments

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { myEnrollments } = require('../controllers/enrollmentController');

const router = express.Router();
router.get('/me', auth, requireRole('student'), myEnrollments);

module.exports = router;
