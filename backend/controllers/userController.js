// controllers/userController.js
// The user directory and the admin's user management.
//
// Who can list whom (GET /api/users?role=...):
//   admin     -> everyone
//   professor -> students and staff (e.g. the names of their students)
//   student   -> staff only (professors and admins), never other students
// Without ?role=, the full list is for admins only.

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
const notify = require('../utils/notify');
const httpError = require('../utils/httpError');
const { removeUpload, removeProof } = require('../utils/files');
const { todayString, formatDay } = require('../utils/time');

const ROLES = ['student', 'professor', 'admin'];

// Which roles each role is allowed to list.
const CAN_LIST = {
  admin: ['student', 'professor', 'admin'],
  professor: ['student', 'professor', 'admin'],
  student: ['professor', 'admin'],
};

// GET /api/users            (admin)  all users
// GET /api/users?role=admin (see the rules above)
async function listUsers(req, res) {
  const role = req.query.role;

  if (!role) {
    if (req.user.role !== 'admin') throw httpError(403, 'You are not allowed to do this.');
  } else if (!CAN_LIST[req.user.role].includes(role)) {
    throw httpError(403, 'You are not allowed to see this list.');
  }

  const filter = role ? { role } : {};
  const users = await User.find(filter).sort({ role: 1, lastName: 1, firstName: 1 });
  res.json({ users });
}

// PATCH /api/users/:id/role   (admin)   body { role }
async function changeRole(req, res) {
  const { role } = req.body;
  if (!ROLES.includes(role)) throw httpError(400, 'Unknown role.');
  // An admin can't change their own role: they could lock everyone out of the admin pages.
  if (req.params.id === req.user.id) throw httpError(400, "You can't change your own role.");

  const user = await User.findById(req.params.id);
  if (!user) throw httpError(404, 'User not found.');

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
  const name = `${user.firstName} ${user.lastName}`;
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
  const meetings = await OfficeHourBooking.find({
    status: 'booked',
    date: { $gte: today },
    $or: [{ student: user._id }, { professor: user._id }],
  });
  for (const meeting of meetings) {
    meeting.status = 'cancelled';
    meeting.cancelReason = 'Account removed by an administrator';
    meeting.cancelledBy = req.user._id;
    await meeting.save();
    const otherPerson = meeting.student.equals(user._id) ? meeting.professor : meeting.student;
    await notify(otherPerson, 'Meeting cancelled', `Your meeting of ${formatDay(meeting.date)} at ${meeting.start} with ${name} was cancelled.`, '/office-hours');
  }

  // 4. Their upcoming room reservations are cancelled (the room becomes free).
  await RoomReservation.updateMany(
    { user: user._id, status: 'booked', date: { $gte: today } },
    { status: 'cancelled', cancelledBy: req.user._id }
  );

  await user.deleteOne();
  res.json({ message: `${name} was deleted.` });
}

module.exports = { listUsers, changeRole, deleteUser };
