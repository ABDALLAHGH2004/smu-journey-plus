// routes/userRoutes.js  -> /api/users
// The list is open to logged-in users with limits (see userController.listUsers);
// changing a role and deleting a user are for admins only.

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/userController');

const router = express.Router();
router.use(auth);

router.get('/', c.listUsers);
router.patch('/:id/role', requireRole('admin'), c.changeRole);
router.delete('/:id', requireRole('admin'), c.deleteUser);

module.exports = router;
