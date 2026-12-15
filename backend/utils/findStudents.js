// utils/findStudents.js
// The "Student" search of the admin lists: the ids of the students whose name or email contains
// the text. Every word must match, so "amira tra" finds Amira Trabelsi.

const User = require('../models/User');
const { escapeRegex } = require('./text');

// A filter on users: each word is somewhere in the first name, the last name or the email.
function nameFilter(search) {
  const words = search.split(/\s+/).filter(Boolean);
  return {
    $and: words.map((word) => {
      const contains = { $regex: escapeRegex(word), $options: 'i' }; // 'i' = ignore case
      return { $or: [{ firstName: contains }, { lastName: contains }, { email: contains }] };
    }),
  };
}

async function findStudentIds(search) {
  const students = await User.find({ role: 'student', ...nameFilter(search) }, '_id');
  return students.map((student) => student._id);
}

module.exports = { nameFilter, findStudentIds };
