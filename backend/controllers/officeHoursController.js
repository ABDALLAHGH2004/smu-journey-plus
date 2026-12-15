// controllers/officeHoursController.js  (Module 2 – Office hours)
// Students book / cancel meetings; professors manage their meetings, weekly hours and days off.
// EVERY rule is checked here, on the server: a web page can always be bypassed.

const OfficeHourBooking = require('../models/OfficeHourBooking');
const Availability = require('../models/Availability');
const DayOff = require('../models/DayOff');
const User = require('../models/User');
const { notify, notifyMany } = require('../utils/notify');
const httpError = require('../utils/httpError');
const { fullName } = require('../utils/text');
const { loadHours, slotsOnDate } = require('../utils/officeHours');
const {
  RULES,
  todayString,
  hoursUntil,
  addMinutes,
  formatDay,
} = require('../utils/time');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// "Upcoming" = still booked and not finished yet.
function isUpcoming(booking) {
  return booking.status === 'booked' && hoursUntil(booking.date, booking.end) > 0;
}

// ======================= STUDENT =======================

// POST /api/office-hours   (student)
// body { professorId, date, start, course, reason, message }
async function bookSlot(req, res) {
  const { professorId, date, start, course, reason, message } = req.body;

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
      course,
      reason,
      message,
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

// ======================= ONE MEETING (its student or its professor) =======================

// Finds a meeting and checks that the user takes part in it; stops with 404 or 403 otherwise.
async function findMyMeeting(id, user) {
  const booking = await OfficeHourBooking.findById(id)
    .populate('student', 'firstName lastName email')
    .populate('professor', 'firstName lastName office');
  if (!booking) throw httpError(404, 'This meeting no longer exists.');
  const isStudent = !!booking.student && booking.student.id === user.id;
  const isProfessor = !!booking.professor && booking.professor.id === user.id;
  if (!isStudent && !isProfessor) throw httpError(403, 'This is not your meeting.');
  return { booking, isStudent, isProfessor };
}

// GET /api/office-hours/:id
async function getBooking(req, res) {
  const { booking } = await findMyMeeting(req.params.id, req.user);
  res.json({ booking });
}

// PATCH /api/office-hours/:id   one URL, three uses:
//   { status: 'cancelled', cancelReason }   the student or the professor cancels
//   { status: 'done' | 'no_show' }          the professor says how it went
//   { course, reason, message }             the student corrects what the meeting is about
async function updateBooking(req, res) {
  const { booking, isStudent } = await findMyMeeting(req.params.id, req.user);
  const { status, cancelReason = '', ...changes } = req.body;

  if (status === 'cancelled') await cancelBooking(booking, cancelReason, req.user, isStudent);
  else if (status) await markMeeting(booking, status, isStudent);
  else await editBooking(booking, changes, isStudent);
  res.json({ booking });
}

// A student can cancel only up to 2 hours before; a professor any time before it starts, but must
// give a reason. The other person is notified.
async function cancelBooking(booking, reason, user, isStudent) {
  if (booking.status !== 'booked') throw httpError(409, 'This meeting cannot be cancelled any more.');
  const hoursLeft = hoursUntil(booking.date, booking.start);
  if (hoursLeft <= 0) throw httpError(409, 'This meeting has already started.');
  if (isStudent && hoursLeft < RULES.MIN_HOURS_BEFORE) {
    throw httpError(409, `You can cancel only up to ${RULES.MIN_HOURS_BEFORE} hours before the meeting.`);
  }
  if (!isStudent && !reason) throw httpError(400, 'Please give a reason for the student.');

  booking.set({ status: 'cancelled', cancelReason: reason, cancelledBy: user._id });
  await booking.save();

  const otherPerson = isStudent ? booking.professor : booking.student;
  if (!otherPerson) return; // the account was deleted: nobody to notify
  const message = `${fullName(user)} cancelled the meeting of ${formatDay(booking.date)} at ${booking.start}.${reason ? ` Reason: ${reason}` : ''}`;
  await notify(otherPerson._id, 'Meeting cancelled', message, '/office-hours');
}

// After the meeting the professor marks it "done" or "no_show" (and can correct a mistake).
async function markMeeting(booking, status, isStudent) {
  if (isStudent) throw httpError(403, 'Only the professor can do this.');
  if (booking.status === 'cancelled') throw httpError(409, 'This meeting was cancelled.');
  if (hoursUntil(booking.date, booking.start) > 0) {
    throw httpError(409, 'You can mark a meeting only after it starts.');
  }
  booking.status = status;
  await booking.save();
}

// The student changes the course, the reason or the message while the meeting is still to come.
// (Another time = cancel and book again, so every booking rule is checked.)
async function editBooking(booking, changes, isStudent) {
  if (!isStudent) throw httpError(403, 'Only the student can edit a booking.');
  if (booking.status !== 'booked' || hoursUntil(booking.date, booking.start) <= 0) {
    throw httpError(409, 'Only an upcoming meeting can be edited.');
  }
  booking.set(changes);
  await booking.save();
}

// DELETE /api/office-hours/:id   only once it is closed (cancelled, done or no-show).
// A student can't erase a no-show: it is the professor's information.
async function deleteBooking(req, res) {
  const { booking, isStudent } = await findMyMeeting(req.params.id, req.user);
  if (booking.status === 'booked') throw httpError(409, 'Only a closed meeting can be deleted. Cancel it first.');
  if (isStudent && booking.status === 'no_show') throw httpError(403, 'Only the professor can delete a no-show.');
  await booking.deleteOne();
  res.json({ message: 'Meeting deleted.' });
}

// ======================= PROFESSOR: WEEKLY HOURS AND DAYS OFF =======================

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
  const { office = '', rows } = req.body;

  // Each row ends after it starts, and two rows of the same day can't overlap.
  // Two ranges overlap when each one starts before the other ends.
  rows.forEach((row, i) => {
    if (row.start >= row.end) throw httpError(400, `${DAY_NAMES[row.day]}: the start time must be before the end time.`);
    const overlap = rows.slice(i + 1).find((other) => other.day === row.day && row.start < other.end && other.start < row.end);
    if (overlap) {
      throw httpError(400, `${DAY_NAMES[row.day]}: ${row.start}–${row.end} and ${overlap.start}–${overlap.end} overlap.`);
    }
  });

  // Replace: delete the old rows, insert the new ones.
  await Availability.deleteMany({ professor: req.user._id });
  await Availability.insertMany(
    rows.map((row) => ({ professor: req.user._id, dayOfWeek: row.day, start: row.start, end: row.end, office }))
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
  const { date, reason = '' } = req.body;
  if (date < todayString()) throw httpError(400, 'Choose today or a future date.');

  const exists = await DayOff.exists({ professor: req.user._id, date });
  if (exists) throw httpError(409, 'This date is already a day off.');
  await DayOff.create({ professor: req.user._id, date, reason });

  // Two calls for the whole day, not two per meeting: cancel them all, then notify everyone.
  const dayMeetings = { professor: req.user._id, date, status: 'booked' };
  const meetings = await OfficeHourBooking.find(dayMeetings);
  await OfficeHourBooking.updateMany(dayMeetings, {
    status: 'cancelled',
    cancelledBy: req.user._id,
    cancelReason: `Professor unavailable${reason ? `: ${reason}` : ''}`,
  });
  await notifyMany(
    meetings.map((meeting) => ({
      user: meeting.student,
      title: 'Meeting cancelled',
      message: `${fullName(req.user)} is not available on ${formatDay(date)}. Your meeting at ${meeting.start} was cancelled.${reason ? ` Reason: ${reason}` : ''}`,
      link: '/office-hours',
    }))
  );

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
  getBooking,
  updateBooking,
  deleteBooking,
  getAvailability,
  saveAvailability,
  addDayOff,
  removeDayOff,
};
