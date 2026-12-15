// controllers/authController.js
// The logic of the /api/auth routes: signup, login, me.
// Each function receives (req, res): read req.body, talk to MongoDB, answer with res.json().
// No try/catch needed: Express 5 sends errors thrown here to middleware/errorHandler.js.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const enrollInAllCourses = require('../utils/enroll');

const MEDTECH_EMAIL = /^[^\s@]+@medtech\.tn$/;
const MIN_PASSWORD_LENGTH = 8;
// How long a login lasts: JWT_EXPIRES_IN in backend/.env ('7d' = 7 days, '1m' = 1 minute, handy
// to show the automatic logout in a demo).
const TOKEN_LIFETIME = process.env.JWT_EXPIRES_IN || '7d';
const DEGREE_CREDITS = 180; // credits needed for the MedTech engineering degree

// Creates the login token. It only contains the user id and role (never the password),
// and it is signed with JWT_SECRET so nobody can change it without us noticing.
function createToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_LIFETIME,
  });
}

// Turns any value into a clean string ('' if it is missing).
function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// POST /api/auth/signup
// Body: { firstName, lastName, email, password, program, year }
// Only STUDENTS can sign up. Professors and admins are created by the university (seed).
async function signup(req, res) {
  const firstName = clean(req.body.firstName);
  const lastName = clean(req.body.lastName);
  const email = clean(req.body.email).toLowerCase();
  const program = clean(req.body.program);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const year = Number(req.body.year);

  // 1. Check the fields. 400 = the request is wrong, with a message the user can read.
  if (!firstName || !lastName) {
    return res.status(400).json({ message: 'First name and last name are required.' });
  }
  if (!MEDTECH_EMAIL.test(email)) {
    return res.status(400).json({ message: 'Use your MedTech email (…@medtech.tn).' });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ message: `The password must have at least ${MIN_PASSWORD_LENGTH} characters.` });
  }
  if (!program) {
    return res.status(400).json({ message: 'Program is required.' });
  }
  if (!Number.isInteger(year) || year < 1 || year > 5) {
    return res.status(400).json({ message: 'Year must be between 1 and 5.' });
  }

  // 2. Email already used? 409 = conflict with an existing record.
  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  // 3. Hash the password. bcrypt adds a random "salt" and is slow on purpose
  //    (10 rounds), so a stolen database doesn't reveal the passwords.
  const passwordHash = await bcrypt.hash(password, 10);

  // 4. Save the student. role is written here on purpose: whatever the request sends
  //    (e.g. role: 'admin'), a signup ALWAYS creates a student.
  const user = await User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role: 'student',
    program,
    year,
    creditsCompleted: 0, // a new account starts with no validated credits
    creditsRequired: DEGREE_CREDITS,
  });

  // 5. Enroll the new student in this semester's courses (no scores, 0 absences).
  await enrollInAllCourses(user._id);

  // 6. 201 = created. We send a token so the student is logged in right away.
  res.status(201).json({ token: createToken(user), user });
}

// POST /api/auth/login
// Body: { email, password }  ->  { token, user }
async function login(req, res) {
  const email = clean(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email });

  // bcrypt.compare() hashes the typed password the same way and compares the hashes.
  // Same message for "unknown email" and "wrong password": we don't tell an attacker
  // which emails have an account.
  const passwordOk = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!passwordOk) {
    return res.status(401).json({ message: 'Wrong email or password.' });
  }

  // res.json(user) uses the toJSON of the model: passwordHash is removed.
  res.json({ token: createToken(user), user });
}

// GET /api/auth/me   (protected by middleware/auth.js)
// The auth middleware already checked the token and loaded the user into req.user.
// The front end calls this when the app starts, to restore the session after a refresh.
async function me(req, res) {
  res.json({ user: req.user });
}

module.exports = { signup, login, me };
