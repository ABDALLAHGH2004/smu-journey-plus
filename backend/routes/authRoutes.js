// routes/authRoutes.js
// URLs of the authentication part. Mounted in server.js under /api/auth, so:
//   POST  /api/auth/signup        create a student account
//   POST  /api/auth/login         get a token
//   GET   /api/auth/me            who am I? (needs the token)
//   PATCH /api/auth/me            edit my profile
//   PUT   /api/auth/me/password   change my password

const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const httpError = require('../utils/httpError');
const { text, integer, password } = require('../utils/fields');
const c = require('../controllers/authController');

const router = express.Router();

const MEDTECH_EMAIL = /^[^\s@]+@medtech\.tn$/;
const MIN_PASSWORD_LENGTH = 8;

// A rule can also be written by hand: it returns the clean value or throws.
function medtechEmail(value) {
  const email = text({ required: 'Email is required.', max: 100, label: 'Email' })(value).toLowerCase();
  if (!MEDTECH_EMAIL.test(email)) throw httpError(400, 'Use your MedTech email (…@medtech.tn).');
  return email;
}
const newPassword = password({
  min: MIN_PASSWORD_LENGTH,
  message: `The password must have at least ${MIN_PASSWORD_LENGTH} characters.`,
});

// optional = true for an edit of the profile: only the fields sent are changed.
const profileRules = (optional) => ({
  firstName: text({ required: optional ? undefined : 'First name is required.', max: 50, label: 'First name' }),
  lastName: text({ required: optional ? undefined : 'Last name is required.', max: 50, label: 'Last name' }),
  program: text({ required: optional ? undefined : 'Program is required.', max: 80, label: 'Program' }),
  year: integer({ min: 1, max: 5, message: 'Year must be between 1 and 5.', optional }),
});
const signupRules = { ...profileRules(false), email: medtechEmail, password: newPassword };
const loginRules = {
  email: (value) => text({ required: 'Email and password are required.', max: 100, label: 'Email' })(value).toLowerCase(),
  password: password({ message: 'Email and password are required.' }),
};
const passwordRules = {
  currentPassword: password({ message: 'Type your current password.' }),
  newPassword,
};

router.post('/signup', validate(signupRules), c.signup);
router.post('/login', validate(loginRules), c.login);
router.get('/me', auth, c.me); // auth runs first: no valid token -> 401, me() never runs
router.patch('/me', auth, validate(profileRules(true)), c.updateMe);
router.put('/me/password', auth, validate(passwordRules), c.changePassword);

module.exports = router;
