// routes/roomRoutes.js  -> /api/rooms  (Module 2 – Rooms)

const express = require('express');
const auth = require('../middleware/auth');
const { listRooms, getAvailability } = require('../controllers/roomController');

const router = express.Router();
router.use(auth);

router.get('/', listRooms);
router.get('/availability', getAvailability); // ?date=YYYY-MM-DD

module.exports = router;
