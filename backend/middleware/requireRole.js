// middleware/requireRole.js
// Lets only some roles use a route. Always used AFTER auth (it needs req.user).
// Usage:   router.get('/users', auth, requireRole('admin'), getUsers);
//          router.post('/exams', auth, requireRole('professor', 'admin'), createExam);

function requireRole(...roles) {
  // requireRole(...) returns the real middleware, which remembers "roles".
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      // 403 = we know who you are, but you are not allowed to do this.
      return res.status(403).json({ message: 'You are not allowed to do this.' });
    }
    next();
  };
}

module.exports = requireRole;
