// routes/userRoutes.js  -> /api/users  (admin only: the user management)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { oneOf } = require('../utils/fields');
const c = require('../controllers/userController');

const router = express.Router();
router.use(auth, requireRole('admin')); // every route below: logged in AND admin

router.get('/', c.listUsers); //                   ?search&role&page
router.patch('/:id', validate({ role: oneOf(['student', 'professor', 'admin'], { message: 'Unknown role.' }) }), c.changeRole);
router.delete('/:id', c.deleteUser);

module.exports = router;
