// controllers/professorController.js
// GET /api/professors              the professors (name, department, office)
// GET /api/professors/:id          one professor, with the courses they teach
// GET /api/professors/:id/slots    their FREE slots, CALCULATED (never stored)

const User = require('../models/User');
const Course = require('../models/Course');
const OfficeHourBooking = require('../models/OfficeHourBooking');
const httpError = require('../utils/httpError');
const { loadHours, slotsOnDate } = require('../utils/officeHours');
const { RULES, DATE_PATTERN, todayString, addDays, addMinutes, hoursUntil } = require('../utils/time');

async function listProfessors(req, res) {
  const professors = await User.find({ role: 'professor' }).sort({ lastName: 1 });
  res.json({ professors });
}

// Find a professor by id or stop with 404 (the id of a student is refused too).
async function findProfessorOr404(id) {
  const professor = await User.findOne({ _id: id, role: 'professor' });
  if (!professor) throw httpError(404, 'Professor not found.');
  return professor;
}

async function getProfessor(req, res) {
  const professor = await findProfessorOr404(req.params.id);
  const courses = await Course.find({ professor: professor._id }, 'code name credits').sort({ code: 1 });
  res.json({ professor: { ...professor.toJSON(), courses } });
}

// GET /api/professors/:id/slots?from=2026-11-28&to=2026-12-11
// Default: the next 14 days. Returns the days that have at least one free slot:
//   [{ date: '2026-11-30', slots: [{ start: '10:00', end: '10:15' }, ...] }, ...]
//
// For each day between from and to:
//   1. the professor's weekly rows for that day (none on a day off)  -> slotsOnDate()
//   2. minus the slots that already have a "booked" booking
//   3. minus the slots less than 2 hours from now (too late to book)
async function getSlots(req, res) {
  const professor = await findProfessorOr404(req.params.id);

  const today = todayString();
  const from = DATE_PATTERN.test(req.query.from || '') && req.query.from > today ? req.query.from : today;
  const lastDay = addDays(today, RULES.DAYS_AHEAD - 1); // students can't book further than 2 weeks
  const to = DATE_PATTERN.test(req.query.to || '') && req.query.to < lastDay ? req.query.to : lastDay;

  const hours = await loadHours(professor._id);
  // All booked meetings of this professor in the period (one query, not one per day).
  const booked = await OfficeHourBooking.find({
    professor: professor._id,
    status: 'booked',
    date: { $gte: from, $lte: to },
  });

  const days = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const free = slotsOnDate(hours, date)
      .filter((slot) => !booked.some((b) => b.date === date && b.start === slot.start)) // step 2
      .filter((slot) => hoursUntil(date, slot.start) >= RULES.MIN_HOURS_BEFORE) // step 3
      .map((slot) => ({ start: slot.start, end: addMinutes(slot.start, slot.minutes) }));
    if (free.length > 0) days.push({ date, slots: free });
  }
  res.json({ days });
}

module.exports = { listProfessors, getProfessor, getSlots };
