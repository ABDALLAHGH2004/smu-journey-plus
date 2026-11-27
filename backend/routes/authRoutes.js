// routes/authRoutes.js
// URLs of the authentication part. Mounted in server.js under /api/auth, so:
//   POST /api/auth/signup   create a student account
//   POST /api/auth/login    get a token
//   GET  /api/auth/me       who am I? (needs the token)

const express = require('express');
const auth = require('../middleware/auth');
const { signup, login, me } = require('../controllers/authController');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', auth, me); // auth runs first: no valid token -> 401, me() never runs

module.exports = router;
