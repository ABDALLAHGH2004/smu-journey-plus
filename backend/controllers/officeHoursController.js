// controllers/officeHoursController.js  (Module 2 – Office hours)
// Students book / cancel meetings; professors manage their meetings, weekly hours and days off.
// EVERY rule is checked here, on the server: a web page can always be bypassed.

const OfficeHourBooking = require('../models/OfficeHourBooking');
const Availability = require('../models/Availability');
const DayOff = require('../models/DayOff');
const User = require('../models/User');
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');
const { loadHours, slotsOnDate } = require('../utils/officeHours');
const {
  RULES,
  DATE_PATTERN,
  TIME_PATTERN,
  todayString,
  hoursUntil,
  addMinutes,
  formatDay,
} = require('../utils/time');

const REASONS = ['course_question', 'grades', 'project', 'other'];

// Full name of a user document: 'Dr. Sami Ben Ali'
const fullName = (user) => `${user.firstName} ${user.lastName}`;

// "Upcoming" = still booked and not finished yet.
function isUpcoming(booking) {
  return booking.status === 'booked' && hoursUntil(booking.date, booking.end) > 0;
}

// ======================= STUDENT =======================

// POST /api/office-hours   (student)
// body { professorId, date, start, course, reason, message }
async function bookSlot(req, res) {
  const { professorId, date, start, course, reason, message } = req.body;

  if (!DATE_PATTERN.test(date || '') || !TIME_PATTERN.test(start || '')) {
    throw httpError(400, 'Choose a date and a time.');
  }
  if (!course || !course.trim()) throw httpError(400, 'Choose a course.');
  if (reason && !REASONS.includes(reason)) throw httpError(400, 'Unknown reason.');

  const professor = await User.findOne({ _id: professorId, role: 'professor' });
  if (!professor) throw httpError(404, 'Professor not found.');

  // Rule 1: at least 2 hours before the slot.
  if (hoursUntil(date, start) < RULES.MIN_HOURS_BEFORE) {
    throw httpError(400, `Bookings close ${RULES.MIN_HOURS_BEFORE} hours before the slot.`);
  }

  // Rule 2: the slot must really be one of the professor's slots (not a day off, not outside the hours).
  // Same calculation as the slots list (utils/officeHours.js).
  const slot = slotsOnDate(await loadHours(professor._id), date).find((s) => s.start === start);
  if (!slot) throw httpError(400, 'This slot is not available.');

  // Rule 3: no double booking (friendly message; the unique index is the final guarantee).
  const taken = await OfficeHourBooking.exists({ professor: professor._id, date, start, status: 'booked' });
  if (taken) throw httpError(409, 'Sorry, this slot was just booked by someone else.');

  // Rule 4: max 2 upcoming meetings with the same professor.
  const myBookings = await OfficeHourBooking.find({
    student: req.user._id,
    professor: professor._id,
    status: 'booked',
    date: { $gte: todayString() },
  });
  if (myBookings.filter(isUpcoming).length >= RULES.MAX_UPCOMING_PER_PROFESSOR) {
    throw httpError(
      400,
      `You already have ${RULES.MAX_UPCOMING_PER_PROFESSOR} upcoming meetings with this professor. Cancel one first.`
    );
  }

  let booking;
  try {
    booking = await OfficeHourBooking.create({
      student: req.user._id,
      professor: professor._id,
      date,
      start,
      end: addMinutes(start, slot.minutes),
      office: slot.office || professor.office || '',
      course: course.trim(),
      reason: reason || 'course_question',
      message: message || '',
    });
  } catch (error) {
    // 11000 = the unique index refused it: someone booked this slot a split second before.
    if (error.code === 11000) throw httpError(409, 'Sorry, this slot was just booked by someone else.');
    throw error;
  }

  await notify(
    professor._id,
    'New booking',
    `${fullName(req.user)} booked ${formatDay(date)} at ${start} (${booking.course}).`,
    '/office-hours'
  );
  res.status(201).json({ booking: await booking.populate('professor', 'firstName lastName office') });
}

// GET /api/office-hours/mine   (student) my bookings, oldest first, with the professor's name
async function myBookings(req, res) {
  const bookings = await OfficeHourBooking.find({ student: req.user._id })
    .sort({ date: 1, start: 1 })
    .populate('professor', 'firstName lastName office');
  res.json({ bookings });
}

// ======================= PROFESSOR =======================

// GET /api/office-hours/meetings   (professor) my meetings, with the student's name
async function myMeetings(req, res) {
  const meetings = await OfficeHourBooking.find({ professor: req.user._id })
    .sort({ date: 1, start: 1 })
    .populate('student', 'firstName lastName email');
  res.json({ meetings });
}

// PATCH /api/office-hours/:id/cancel   (the student or the professor of the meeting)
// body { reason }
//  - a student can cancel only up to 2 hours before
//  - a professor can cancel any upcoming meeting, but must give a reason
// The other person is notified.
async function cancelBooking(req, res) {
  const booking = await OfficeHourBooking.findById(req.params.id);
  if (!booking || booking.status !== 'booked') throw httpError(400, 'This meeting cannot be cancelled.');

  const isStudent = booking.student.equals(req.user._id);
  const isProfessor = booking.professor.equals(req.user._id);
  if (!isStudent && !isProfessor) throw httpError(403, 'You can only cancel your own meetings.');

  if (hoursUntil(booking.date, booking.start) <= 0) throw httpError(400, 'This meeting has already started.');
  if (isStudent && hoursUntil(booking.date, booking.start) < RULES.MIN_HOURS_BEFORE) {
    throw httpError(400, `You can cancel only up to ${RULES.MIN_HOURS_BEFORE} hours before the meeting.`);
  }
  const reason = (req.body.reason || '').trim();
  if (isProfessor && !reason) throw httpError(400, 'Please give a reason for the student.');

  booking.status = 'cancelled';
  booking.cancelReason = reason;
  booking.cancelledBy = req.user._id;
  await booking.save();

  const when = `${formatDay(booking.date)} at ${booking.start}`;
  if (isStudent) {
    await notify(booking.professor, 'Meeting cancelled', `${fullName(req.user)} cancelled the meeting of ${when}.`, '/office-hours');
  } else {
    await notify(booking.student, 'Meeting cancelled', `${fullName(req.user)} cancelled your meeting of ${when}. Reason: ${reason}`, '/office-hours');
  }
  res.json({ booking });
}

// PATCH /api/office-hours/:id/status   (professor)   body { status: 'done' | 'no_show' }
async function setMeetingStatus(req, res) {
  const { status } = req.body;
  if (!['done', 'no_show'].includes(status)) throw httpError(400, 'Unknown status.');

  const booking = await OfficeHourBooking.findById(req.params.id);
  if (!booking) throw httpError(404, 'Meeting not found.');
  if (!booking.professor.equals(req.user._id)) throw httpError(403, 'This is not your meeting.');
  if (booking.status === 'cancelled') throw httpError(400, 'This meeting was cancelled.');
  if (hoursUntil(booking.date, booking.start) > 0) {
    throw httpError(400, 'You can mark a meeting only after it starts.');
  }

  booking.status = status;
  await booking.save();
  res.json({ booking });
}

// ---------- Weekly hours ----------

// The professor's hours in the shape the page uses:
// { office, slotMinutes, weekly: [{ id, day, start, end }], exceptions: [{ date, reason }] }
async function availabilityOf(professor) {
  const { rows, daysOff } = await loadHours(professor._id);
  return {
    office: professor.office || '',
    slotMinutes: rows[0] ? rows[0].slotMinutes : 15,
    weekly: rows
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.start.localeCompare(b.start))
      .map((row) => ({ id: row.id, day: row.dayOfWeek, start: row.start, end: row.end })),
    exceptions: daysOff
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ date: d.date, reason: d.reason })),
  };
}

// GET /api/office-hours/availability   (professor)
async function getAvailability(req, res) {
  res.json({ availability: await availabilityOf(req.user) });
}

// PUT /api/office-hours/availability   (professor)
// body { office, rows: [{ day, start, end }] }  -> replaces ALL the weekly rows.
// Meetings already booked stay booked, even if they are outside the new hours.
async function saveAvailability(req, res) {
  const office = (req.body.office || '').trim();
  const rows = Array.isArray(req.body.rows) ? req.body.rows : [];

  for (const row of rows) {
    const day = Number(row.day);
    if (!Number.isInteger(day) || day < 0 || day > 6) throw httpError(400, 'Each row needs a day of the week.');
    if (!TIME_PATTERN.test(row.start || '') || !TIME_PATTERN.test(row.end || '') || row.start >= row.end) {
      throw httpError(400, 'Each row needs a start time before its end time.');
    }
  }

  // Replace: delete the old rows, insert the new ones.
  await Availability.deleteMany({ professor: req.user._id });
  await Availability.insertMany(
    rows.map((row) => ({ professor: req.user._id, dayOfWeek: Number(row.day), start: row.start, end: row.end, office }))
  );

  // The office is also kept on the professor (shown in the list of professors).
  req.user.office = office;
  await req.user.save();

  res.json({ availability: await availabilityOf(req.user) });
}

// ---------- Days off ----------

// POST /api/office-hours/days-off   (professor)   body { date, reason }
// Every meeting booked that day is cancelled and the student is notified.
async function addDayOff(req, res) {
  const date = req.body.date || '';
  const reason = (req.body.reason || '').trim();
  if (!DATE_PATTERN.test(date) || date < todayString()) throw httpError(400, 'Choose today or a future date.');

  const exists = await DayOff.exists({ professor: req.user._id, date });
  if (exists) throw httpError(409, 'This date is already a day off.');
  await DayOff.create({ professor: req.user._id, date, reason });

  const meetings = await OfficeHourBooking.find({ professor: req.user._id, date, status: 'booked' });
  for (const meeting of meetings) {
    meeting.status = 'cancelled';
    meeting.cancelledBy = req.user._id;
    meeting.cancelReason = `Professor unavailable${reason ? ': ' + reason : ''}`;
    await meeting.save();
    await notify(
      meeting.student,
      'Meeting cancelled',
      `${fullName(req.user)} is not available on ${formatDay(date)}. Your meeting at ${meeting.start} was cancelled.${reason ? ' Reason: ' + reason : ''}`,
      '/office-hours'
    );
  }

  res.status(201).json({ availability: await availabilityOf(req.user), cancelledCount: meetings.length });
}

// DELETE /api/office-hours/days-off/:date   (professor)
async function removeDayOff(req, res) {
  await DayOff.deleteOne({ professor: req.user._id, date: req.params.date });
  res.json({ availability: await availabilityOf(req.user) });
}

module.exports = {
  bookSlot,
  myBookings,
  myMeetings,
  cancelBooking,
  setMeetingStatus,
  getAvailability,
  saveAvailability,
  addDayOff,
  removeDayOff,
};
