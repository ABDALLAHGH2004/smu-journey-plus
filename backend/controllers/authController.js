// controllers/authController.js
// The logic of the /api/auth routes: signup, login, me, and my profile.
// The fields are already checked by validate() (see routes/authRoutes.js).
// Each function receives (req, res): read req.body, talk to MongoDB, answer with res.json().
// No try/catch needed: Express 5 sends errors thrown here to middleware/errorHandler.js.

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const enrollInAllCourses = require('../utils/enroll');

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

// POST /api/auth/signup
// Body: { firstName, lastName, email, password, program, year }
// Only STUDENTS can sign up. Professors and admins are created by the university (seed).
async function signup(req, res) {
  const { firstName, lastName, email, password, program, year } = req.body;

  // 1. Email already used? 409 = conflict with an existing record.
  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  // 2. Hash the password. bcrypt adds a random "salt" and is slow on purpose
  //    (10 rounds), so a stolen database doesn't reveal the passwords.
  const passwordHash = await bcrypt.hash(password, 10);

  // 3. Save the student. role is written here on purpose: whatever the request sends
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

  // 4. Enroll the new student in this semester's courses (no scores, 0 absences).
  await enrollInAllCourses(user._id);

  // 5. 201 = created. We send a token so the student is logged in right away.
  res.status(201).json({ token: createToken(user), user });
}

// POST /api/auth/login
// Body: { email, password }  ->  { token, user }
async function login(req, res) {
  const { email, password } = req.body;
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

// PATCH /api/auth/me   body { firstName, lastName, program, year }, all optional
// My own profile. The email and the role can't be changed here (validate() drops them).
async function updateMe(req, res) {
  const { program, year, ...names } = req.body;
  req.user.set(names);
  if (req.user.role === 'student') req.user.set({ program, year }); // only students have them
  await req.user.save();
  res.json({ user: req.user });
}

// PUT /api/auth/me/password   body { currentPassword, newPassword }
// The current password is asked again: someone who finds an open laptop can't lock the owner out.
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const passwordOk = await bcrypt.compare(currentPassword, req.user.passwordHash);
  // 400 and not 401: the session is fine (a 401 would log the user out, see the front end's api.js)
  if (!passwordOk) return res.status(400).json({ message: 'Your current password is wrong.' });

  req.user.passwordHash = await bcrypt.hash(newPassword, 10);
  await req.user.save();
  res.json({ message: 'Password changed.' });
}

module.exports = { signup, login, me, updateMe, changePassword };
