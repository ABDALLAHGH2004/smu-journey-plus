// controllers/adminController.js
// GET /api/admin/stats   (admin): the numbers of the admin dashboard, counted by MongoDB.

const User = require('../models/User');
const LostItem = require('../models/LostItem');

async function getStats(req, res) {
  // First day of the current month at 00:00, for "returned this month".
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Promise.all: all the counts run at the same time.
  const [students, professors, admins, openLost, openFound, returnedThisMonth, perCategory] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'professor' }),
    User.countDocuments({ role: 'admin' }),
    LostItem.countDocuments({ type: 'lost', status: 'open' }),
    LostItem.countDocuments({ type: 'found', status: 'open' }),
    LostItem.countDocuments({ status: 'returned', returnedAt: { $gte: monthStart } }),
    // aggregate: group the items by category and count them -> [{ _id: 'keys', count: 3 }, ...]
    LostItem.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);

  // [{ _id: 'keys', count: 3 }] -> { keys: 3 }
  const itemsPerCategory = {};
  perCategory.forEach((row) => {
    itemsPerCategory[row._id] = row.count;
  });

  res.json({ students, professors, admins, openLost, openFound, returnedThisMonth, itemsPerCategory });
}

module.exports = { getStats };
