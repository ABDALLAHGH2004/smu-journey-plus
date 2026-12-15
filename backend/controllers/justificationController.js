// controllers/justificationController.js  (Module 3 – Absences)
// The student sends a proof for an absence; the admin approves (absences - 1) or rejects it.
// The proof file arrives through middleware/upload.js (uploadProof: image or PDF, max size in config/rules.js).

const AbsenceJustification = require('../models/AbsenceJustification');
const Enrollment = require('../models/Enrollment');
const notify = require('../utils/notify');
const notifyAdmins = require('../utils/notifyAdmins');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { findStudentIds } = require('../utils/findStudents');
const { fullName, queryText } = require('../utils/text');
const { removeProof, proofPath } = require('../utils/files');
const { DATE_PATTERN, todayString, formatDay } = require('../utils/time');

const REASONS = ['medical', 'family', 'university', 'other'];
// The fields sent with each justification (course code + name, the student for the admin).
function withDetails(query) {
  return query
    .populate('course', 'code name')
    .populate('student', 'firstName lastName email')
    .populate('reviewedBy', 'firstName lastName');
}

// ======================= STUDENT =======================

// POST /api/justifications   (multipart: courseId, date, reason, details, proof)
async function createJustification(req, res) {
  try {
    const { courseId, date, reason } = req.body;
    const details = (req.body.details || '').trim();

    if (!req.file) throw httpError(400, 'Please add a proof (image or PDF).');
    if (!DATE_PATTERN.test(date || '') || date > todayString()) {
      throw httpError(400, 'The date of the absence cannot be in the future.');
    }
    if (!REASONS.includes(reason)) throw httpError(400, 'Choose a reason.');

    // The student must be enrolled in that course, with at least one absence to justify.
    const enrollment = await Enrollment.findOne({ student: req.user._id, course: courseId }).populate('course', 'code');
    if (!enrollment) throw httpError(400, 'Choose one of your courses.');
    if (enrollment.absences === 0) throw httpError(400, `You have no absence to justify in ${enrollment.course.code}.`);

    // Same course + same date already sent (and not rejected) -> refuse the duplicate.
    const duplicate = await AbsenceJustification.exists({
      student: req.user._id,
      course: courseId,
      date,
      status: { $ne: 'rejected' },
    });
    if (duplicate) throw httpError(409, 'You already sent a justification for this course and date.');

    const justification = await AbsenceJustification.create({
      student: req.user._id,
      course: courseId,
      date,
      reason,
      details,
      proofFile: req.file.filename, // saved in backend/proofs/ (private)
      proofName: req.file.originalname,
    });

    await notifyAdmins(
      'New absence proof',
      `${fullName(req.user)} justified an absence in ${enrollment.course.code} (${formatDay(date)}).`,
      '/absences'
    );
    res.status(201).json({ justification: await withDetails(AbsenceJustification.findById(justification._id)) });
  } catch (error) {
    if (req.file) removeProof(req.file.filename); // refused: don't keep the file
    throw error;
  }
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

// Only a pending justification can be reviewed.
async function findPending(id) {
  const justification = await AbsenceJustification.findById(id).populate('course', 'code');
  if (!justification) throw httpError(404, 'This justification no longer exists.');
  if (justification.status !== 'pending') throw httpError(400, 'This justification was already reviewed.');
  return justification;
}

// PATCH /api/justifications/:id/approve
// The student loses one absence in that course (never below 0).
async function approve(req, res) {
  const justification = await findPending(req.params.id);

  // $inc -1 only if absences > 0 (the filter), so the count can never become negative.
  const enrollment = await Enrollment.findOneAndUpdate(
    { student: justification.student, course: justification.course._id, absences: { $gt: 0 } },
    { $inc: { absences: -1 } },
    { returnDocument: 'after' }
  );

  justification.status = 'approved';
  justification.reviewedBy = req.user._id;
  justification.reviewedAt = new Date();
  await justification.save();

  const count = enrollment ? enrollment.absences : 0;
  await notify(
    justification.student,
    'Absence justified',
    `Your absence of ${formatDay(justification.date)} in ${justification.course.code} was approved. You now have ${count} absence(s) in this course.`,
    '/absences'
  );
  res.json({ justification: await withDetails(AbsenceJustification.findById(justification._id)), absences: count });
}

// PATCH /api/justifications/:id/reject   body { reason }   (the reason is required)
async function reject(req, res) {
  const reason = (req.body.reason || '').trim();
  if (!reason) throw httpError(400, 'Please give a reason for the rejection.');
  const justification = await findPending(req.params.id);

  justification.status = 'rejected';
  justification.rejectReason = reason;
  justification.reviewedBy = req.user._id;
  justification.reviewedAt = new Date();
  await justification.save();

  await notify(
    justification.student,
    'Absence proof rejected',
    `Your proof for ${justification.course.code} (${formatDay(justification.date)}) was rejected. Reason: ${reason}`,
    '/absences'
  );
  res.json({ justification: await withDetails(AbsenceJustification.findById(justification._id)) });
}

module.exports = { createJustification, myJustifications, getJustification, getProof, listJustifications, approve, reject };
