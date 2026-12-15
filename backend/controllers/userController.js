// controllers/userController.js
// The admin's user management: list (with a search), change a role, delete an account.
// The other roles never read this list: a student sees the professors through GET /api/professors,
// a professor sees their own students through their courses.

const User = require('../models/User');
const LostItem = require('../models/LostItem');
const Notification = require('../models/Notification');
const Availability = require('../models/Availability');
const DayOff = require('../models/DayOff');
const OfficeHourBooking = require('../models/OfficeHourBooking');
const RoomReservation = require('../models/RoomReservation');
const Enrollment = require('../models/Enrollment');
const DocumentRequest = require('../models/DocumentRequest');
const AbsenceJustification = require('../models/AbsenceJustification');
const ExamSeat = require('../models/ExamSeat');
const { notifyMany } = require('../utils/notify');
const Course = require('../models/Course');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { nameFilter } = require('../utils/findStudents');
const { fullName, queryText } = require('../utils/text');
const { removeUpload, removeProof } = require('../utils/files');
const { todayString, formatDay } = require('../utils/time');

const ROLES = ['student', 'professor', 'admin'];

// GET /api/users?search=amira&role=student&page=1   (admin)   by role, then by name
async function listUsers(req, res) {
  const filter = {};
  if (ROLES.includes(req.query.role)) filter.role = req.query.role;
  const search = queryText(req.query.search);
  if (search) Object.assign(filter, nameFilter(search));

  // _id last: two people with the same name always stay in the same order from page to page.
  res.json(await paginate(req, User, filter, (q) => q.sort({ role: 1, lastName: 1, firstName: 1, _id: 1 })));
}

// The courses need their professor: their account and their role can't disappear.
async function checkTeachesNothing(user) {
  const count = await Course.countDocuments({ professor: user._id });
  if (count > 0) throw httpError(409, `${fullName(user)} teaches ${count} course(s) this semester.`);
}

// PATCH /api/users/:id   (admin)   body { role }
async function changeRole(req, res) {
  const { role } = req.body;
  // An admin can't change their own role: they could lock everyone out of the admin pages.
  if (req.params.id === req.user.id) throw httpError(400, "You can't change your own role.");

  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found.');

  if (role !== 'professor') await checkTeachesNothing(user);

  user.role = role;
  await user.save();
  res.json({ user });
}

// DELETE /api/users/:id   (admin, never yourself)
// Removing an account also removes what belongs only to them, and cancels what involves
// other people (who are told by a notification).
async function deleteUser(req, res) {
  if (req.params.id === req.user.id) throw httpError(400, "You can't delete your own account.");

  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found.');
  await checkTeachesNothing(user);
  const name = fullName(user);
  const today = todayString();

  // 1. Their Lost & Found posts (and the photo files).
  const items = await LostItem.find({ postedBy: user._id });
  items.forEach((item) => removeUpload(item.photoUrl));
  await LostItem.deleteMany({ postedBy: user._id });

  // 2. Their notifications, office hours and days off.
  await Notification.deleteMany({ user: user._id });
  await Availability.deleteMany({ professor: user._id });
  await DayOff.deleteMany({ professor: user._id });

  // 2b. Their courses, document requests, absence proofs (and the files) and exam seats.
  const proofs = await AbsenceJustification.find({ student: user._id });
  proofs.forEach((proof) => removeProof(proof.proofFile));
  await Promise.all([
    Enrollment.deleteMany({ student: user._id }),
    DocumentRequest.deleteMany({ student: user._id }),
    AbsenceJustification.deleteMany({ student: user._id }),
    ExamSeat.deleteMany({ student: user._id }),
  ]);

  // 3. Their upcoming meetings are cancelled; the other person is notified.
  //    Two calls for the whole list, not two per meeting.
  const theirMeetings = {
    status: 'booked',
    date: { $gte: today },
    $or: [{ student: user._id }, { professor: user._id }],
  };
  const meetings = await OfficeHourBooking.find(theirMeetings);
  await OfficeHourBooking.updateMany(theirMeetings, {
    status: 'cancelled',
    cancelReason: 'Account removed by an administrator',
    cancelledBy: req.user._id,
  });
  await notifyMany(
    meetings.map((meeting) => ({
      user: meeting.student.equals(user._id) ? meeting.professor : meeting.student, // the other person
      title: 'Meeting cancelled',
      message: `Your meeting of ${formatDay(meeting.date)} at ${meeting.start} with ${name} was cancelled.`,
      link: '/office-hours',
    }))
  );

  // 4. Their upcoming room reservations are cancelled (the room becomes free).
  await RoomReservation.updateMany(
    { user: user._id, status: 'booked', date: { $gte: today } },
    { status: 'cancelled', cancelledBy: req.user._id }
  );

  await user.deleteOne();
  res.json({ message: `${name} was deleted.` });
}

module.exports = { listUsers, changeRole, deleteUser };
