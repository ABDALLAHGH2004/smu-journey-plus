// routes/notificationRoutes.js  -> /api/notifications  (always MINE: the controller filters by user)

const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { oneOf } = require('../utils/fields');
const c = require('../controllers/notificationController');

const router = express.Router();
router.use(auth);

const readRules = { read: oneOf([true], { message: 'The only possible change is { read: true }.' }) };

router.get('/', c.myNotifications); //                          the 50 most recent
router.patch('/', validate(readRules), c.markAllRead); //       all as read
router.patch('/:id', validate(readRules), c.markRead); //       one as read

module.exports = router;
