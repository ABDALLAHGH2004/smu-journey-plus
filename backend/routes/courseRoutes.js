// routes/courseRoutes.js  -> /api/courses  (reference data, read only)

const express = require('express');
const auth = require('../middleware/auth');
const { listCourses } = require('../controllers/courseController');

const router = express.Router();
router.get('/', auth, listCourses);

module.exports = router;
