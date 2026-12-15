// routes/dashboardRoutes.js  -> /api/dashboard  (the answer depends on the role)

const express = require('express');
const auth = require('../middleware/auth');
const { getDashboard, getBadges } = require('../controllers/dashboardController');

const router = express.Router();
router.get('/', auth, getDashboard);
router.get('/badges', auth, getBadges); // the numbers of the menu

module.exports = router;
