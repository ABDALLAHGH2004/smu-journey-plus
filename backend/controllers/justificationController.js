// controllers/justificationController.js  (Module 3 – Absences)
// The student sends a proof for an absence; the admin approves (absences - 1) or rejects it.
// The proof file arrives through middleware/upload.js (uploadProof: image or PDF, max size in config/rules.js).

const AbsenceJustification = require('../models/AbsenceJustification');
const Enrollment = require('../models/Enrollment');
const { notify, notifyRole } = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { findStudentIds } = require('../utils/findStudents');
const { fullName, queryText } = require('../utils/text');
const { removeProof, proofPath } = require('../utils/files');
const { todayString, formatDay } = require('../utils/time');

// The fields sent with each justification (course code + name, the student for the admin).
function withDetails(query) {
  return query
    .populate('course', 'code name')
    .populate('student', 'firstName lastName email')
    .populate('reviewedBy', 'firstName lastName');
}

// ======================= STUDENT =======================

// The checks shared by a new justification and an edit. Returns the enrollment (with the course code).
// exceptId: the justification being edited (it is not a duplicate of itself).
async function checkAbsence(studentId, courseId, date, exceptId = null) {
  // 'YYYY-MM-DD' texts can be compared directly.
  if (date > todayString()) throw httpError(400, 'The date of the absence cannot be in the future.');

  // The student must be enrolled in that course, with at least one absence to justify.
  const enrollment = await Enrollment.findOne({ student: studentId, course: courseId }).populate('course', 'code');
  if (!enrollment) throw httpError(400, 'Choose one of your courses.');
  if (enrollment.absences === 0) throw httpError(400, `You have no absence to justify in ${enrollment.course.code}.`);

  // Same course + same date already sent (and not rejected) -> refuse the duplicate.
  const duplicate = await AbsenceJustification.exists({
    _id: { $ne: exceptId },
    student: studentId,
    course: courseId,
    date,
    status: { $ne: 'rejected' },
  });
  if (duplicate) throw httpError(409, 'You already sent a justification for this course and date.');
  return enrollment;
}

// POST /api/justifications   (multipart: courseId, date, reason, details, proof)
// If anything is refused, middleware/errorHandler.js deletes the file multer saved.
async function createJustification(req, res) {
  const { courseId, date, reason, details } = req.body;
  if (!req.file) throw httpError(400, 'Please add a proof (image or PDF).');
  const enrollment = await checkAbsence(req.user._id, courseId, date);

  const justification = await AbsenceJustification.create({
    student: req.user._id,
    course: courseId,
    date,
    reason,
    details,
    proofFile: req.file.filename, // saved in backend/proofs/ (private)
    proofName: req.file.originalname,
  });

  await notifyRole(
    'admin',
    'New absence proof',
    `${fullName(req.user)} justified an absence in ${enrollment.course.code} (${formatDay(date)}).`,
    '/absences'
  );
  res.status(201).json({ justification: await withDetails(AbsenceJustification.findById(justification._id)) });
}

// GET /api/justifications/mine?page=1   newest first
async function myJustifications(req, res) {
  const mine = { student: req.user._id };
  res.json(await paginate(req, AbsenceJustification, mine, (q) => withDetails(q.sort({ createdAt: -1 }))));
}

// ======================= STUDENT (owner) or ADMIN =======================

// A justification is private: only the student who sent it, or an admin, may read it.
async function findReadable(id, user) {
  const justification = await withDetails(AbsenceJustification.findById(id));
  if (!justification) throw httpError(404, 'This justification no longer exists.');
  const isOwner = justification.student && justification.student.id === user.id;
  if (!isOwner && user.role !== 'admin') throw httpError(403, 'You can only see your own justifications.');
  return justification;
}

// GET /api/justifications/:id
async function getJustification(req, res) {
  res.json({ justification: await findReadable(req.params.id, req.user) });
}

// GET /api/justifications/:id/proof   the file itself (image or PDF)
// The proof is a medical certificate most of the time: never served as a public file.
async function getProof(req, res) {
  const justification = await findReadable(req.params.id, req.user);
  // private, no-store: the browser must not keep a copy for the next person on this computer.
  res.set('Cache-Control', 'private, no-store');
  res.sendFile(proofPath(justification.proofFile), (error) => {
    // The file was removed from the disk by hand: a clear 404 instead of a server error.
    if (error && !res.headersSent) res.status(404).json({ message: 'The proof file was not found.' });
  });
}

// ======================= ADMIN =======================

// GET /api/justifications?status=pending|approved|rejected|all&course=<course id>&search=amira&page=1
//   newest first; status 'pending' (default) = still to review
async function listJustifications(req, res) {
  const filter = {};
  const status = queryText(req.query.status) || 'pending';
  if (status !== 'all') filter.status = status;
  if (req.query.course) filter.course = queryText(req.query.course);
  const search = queryText(req.query.search);
  if (search) filter.student = { $in: await findStudentIds(search) };

  res.json(await paginate(req, AbsenceJustification, filter, (q) => withDetails(q.sort({ createdAt: -1 }))));
}

// ======================= CHANGES =======================

// PATCH /api/justifications/:id   one URL, two uses:
//   body { status: 'approved' | 'rejected', rejectReason }      -> the admin's decision
//   multipart { courseId, date, reason, details, proof }        -> its student corrects it
// Both only while it is pending.
async function updateJustification(req, res) {
  const justification = await findReadable(req.params.id, req.user);
  if (justification.status !== 'pending') throw httpError(409, 'This justification was already reviewed.');

  const answer = {};
  if (req.body.status) answer.absences = await review(justification, req.body, req.user);
  else await editJustification(justification, req.body, req.file, req.user);

  answer.justification = await withDetails(AbsenceJustification.findById(justification._id));
  res.json(answer);
}

// The student corrects the course, the date, the reason, the details or the proof.
async function editJustification(justification, changes, file, user) {
  if (!justification.student || justification.student.id !== user.id) {
    throw httpError(403, 'Only the student can edit a justification.');
  }
  const courseId = changes.courseId || justification.course.id;
  const date = changes.date || justification.date;
  await checkAbsence(user._id, courseId, date, justification._id);

  const oldProof = justification.proofFile;
  justification.set({ ...changes, course: courseId, date });
  if (file) justification.set({ proofFile: file.filename, proofName: file.originalname });
  await justification.save();
  if (file) removeProof(oldProof); // only after the save: never lose the old file for nothing
}

// The admin approves (the student loses one absence) or rejects (a reason is required).
// Returns the student's number of absences in this course (undefined after a rejection).
async function review(justification, { status, rejectReason }, admin) {
  if (admin.role !== 'admin') throw httpError(403, 'Only an administrator can review a justification.');
  if (status === 'rejected' && !rejectReason) throw httpError(400, 'Please give a reason for the rejection.');

  justification.set({ status, reviewedBy: admin._id, reviewedAt: new Date() });
  if (status === 'rejected') justification.rejectReason = rejectReason;
  await justification.save();

  const { student, course } = justification;
  const day = formatDay(justification.date);
  if (status === 'rejected') {
    const message = `Your proof for ${course.code} (${day}) was rejected. Reason: ${rejectReason}`;
    await notify(student._id, 'Absence proof rejected', message, '/absences');
    return undefined;
  }

  // $inc -1 only if absences > 0 (the filter), so the count can never become negative.
  const enrollment = await Enrollment.findOneAndUpdate(
    { student: student._id, course: course._id, absences: { $gt: 0 } },
    { $inc: { absences: -1 } },
    { returnDocument: 'after' }
  );
  const count = enrollment ? enrollment.absences : 0;
  const message = `Your absence of ${day} in ${course.code} was approved. You now have ${count} absence(s) in this course.`;
  await notify(student._id, 'Absence justified', message, '/absences');
  return count;
}

// DELETE /api/justifications/:id   its student or an admin, only once REJECTED.
// An approved one must stay: without it, the same absence could be justified (and removed) twice.
async function deleteJustification(req, res) {
  const justification = await findReadable(req.params.id, req.user);
  if (justification.status !== 'rejected') throw httpError(409, 'Only a rejected justification can be deleted.');
  await justification.deleteOne();
  removeProof(justification.proofFile); // the file goes with it
  res.json({ message: 'Justification deleted.' });
}

module.exports = {
  createJustification,
  myJustifications,
  getJustification,
  getProof,
  listJustifications,
  updateJustification,
  deleteJustification,
};
