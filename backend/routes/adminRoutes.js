// routes/adminRoutes.js  -> /api/admin  (admin only)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const { getStats } = require('../controllers/adminController');

const router = express.Router();
router.use(auth, requireRole('admin')); // every route below: logged in AND admin

router.get('/stats', getStats);

module.exports = router;
