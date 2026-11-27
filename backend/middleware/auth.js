// middleware/auth.js
// Protects a route: only requests with a valid login token get through.
//
// The browser sends the token in a header:   Authorization: Bearer <token>
// If it is valid, we load the user and put it in req.user for the controller.
// Usage:   router.get('/me', auth, getMe);

const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function auth(req, res, next) {
  const header = req.headers.authorization || ''; // "Bearer eyJhbGci..."

  // No header, or not the "Bearer <token>" format -> not logged in.
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please log in first.' });
  }
  const token = header.slice('Bearer '.length);

  // jwt.verify() checks the signature (made with our JWT_SECRET) and the expiry date.
  // It throws if the token was changed, signed with another secret, or is expired.
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired. Please log in again.' });
  }

  // The token contains the user id. We read the user again from MongoDB,
  // so a deleted account (or a changed role) is taken into account right away.
  const user = await User.findById(payload.id);
  if (!user) {
    return res.status(401).json({ message: 'This account no longer exists.' });
  }

  req.user = user; // available in the next middleware / controller
  next();
}

module.exports = auth;
