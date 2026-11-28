// routes/notificationRoutes.js  -> /api/notifications

const express = require('express');
const auth = require('../middleware/auth');
const c = require('../controllers/notificationController');

const router = express.Router();
router.use(auth);

router.get('/', c.myNotifications);
router.patch('/read-all', c.markAllRead); // before '/:id/read' so "read-all" is not taken as an id
router.patch('/:id/read', c.markRead);

module.exports = router;
