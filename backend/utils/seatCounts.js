// utils/seatCounts.js
// The number of seated students of several exams, with ONE query.
// (Counting exam by exam would send one query per exam: 50 exams = 50 queries.)
//
//   const counts = await seatCounts(exams);   // { '<exam id>': 24, ... }
//   counts[exam.id] || 0                      // an exam without seats is not in the object

const ExamSeat = require('../models/ExamSeat');

async function seatCounts(exams) {
  // $match: the seats of these exams.   $group: one line per exam, adding 1 for each seat.
  const rows = await ExamSeat.aggregate([
    { $match: { exam: { $in: exams.map((exam) => exam._id) } } },
    { $group: { _id: '$exam', count: { $sum: 1 } } },
  ]);

  // [{ _id: exam1, count: 24 }, ...] -> { exam1: 24, ... }
  const counts = {};
  rows.forEach((row) => {
    counts[row._id.toString()] = row.count;
  });
  return counts;
}

module.exports = seatCounts;
