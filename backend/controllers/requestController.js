// controllers/requestController.js  (Module 3 – Document requests)
// Students ask for documents; the admin moves each request along the status flow.
// The flow (which status can follow which) is config/rules.js -> REQUEST_TRANSITIONS.

const DocumentRequest = require('../models/DocumentRequest');
const User = require('../models/User');
const notify = require('../utils/notify');
const notifyAdmins = require('../utils/notifyAdmins');
const httpError = require('../utils/httpError');
const { fullName, escapeRegex } = require('../utils/text');
const { REQUEST_TRANSITIONS, OPEN_STATUSES } = require('../config/rules');

const DOC_LABELS = {
  enrollment_certificate: 'Enrollment certificate',
  attendance_certificate: 'Attendance certificate',
  transcript: 'Transcript',
  internship_agreement: 'Internship agreement',
};

// 'Transcript' or 'Other: Internship certificate'
function docLabel(request) {
  return request.type === 'other' ? `Other: ${request.otherText}` : DOC_LABELS[request.type];
}

// Load requests with the student and the people of the timeline (names only).
function withDetails(query) {
  return query
    .populate('student', 'firstName lastName email program year')
    .populate('history.by', 'firstName lastName role');
}

// The student's notification after each admin change.
function statusMessage(request) {
  const doc = docLabel(request);
  const note = request.adminNote ? ` Note: ${request.adminNote}` : '';
  const messages = {
    in_progress: ['Request in progress', `Your request "${doc}" is being processed.${note}`],
    ready: ['Request ready', `Your document "${doc}" is ready to collect.${note}`],
    collected: ['Request collected', `You collected "${doc}". This request is now closed.`],
    rejected: ['Request rejected', `Your request "${doc}" was rejected. Reason: ${request.rejectReason}`],
  };
  return messages[request.status];
}

// Moves a request to newStatus if the flow allows it, and adds a line to its history.
function applyStatus(request, newStatus, note, userId) {
  if (!REQUEST_TRANSITIONS[request.status].includes(newStatus)) {
    throw httpError(400, `A request that is "${request.status}" cannot become "${newStatus}".`);
  }
  request.status = newStatus;
  request.history.push({ status: newStatus, date: new Date(), note, by: userId });
}

// ======================= STUDENT =======================

// POST /api/requests   body { type, otherText, language, copies, comment }
async function createRequest(req, res) {
  const { type, language, comment } = req.body;
  const otherText = (req.body.otherText || '').trim();
  const copies = Number(req.body.copies || 1);

  if (type === 'other' && !otherText) throw httpError(400, 'Describe the document you need.');
  if (!Number.isInteger(copies) || copies < 1 || copies > 3) throw httpError(400, 'You can ask for 1 to 3 copies.');

  const request = await DocumentRequest.create({
    student: req.user._id,
    type,
    otherText: type === 'other' ? otherText : '',
    language,
    copies,
    comment,
    status: 'pending',
    history: [{ status: 'pending', date: new Date(), note: '', by: req.user._id }],
  });

  await notifyAdmins(
    'New document request',
    `${fullName(req.user)} requested: ${docLabel(request)}.`,
    `/requests/${request.id}` // the bell opens this exact request
  );
  res.status(201).json({ request });
}

// GET /api/requests/mine   newest first
async function myRequests(req, res) {
  const requests = await DocumentRequest.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .populate('history.by', 'firstName lastName role');
  res.json({ requests });
}

// PATCH /api/requests/:id/cancel   only the student who made it, only while pending
async function cancelRequest(req, res) {
  const request = await DocumentRequest.findById(req.params.id);
  if (!request || !request.student.equals(req.user._id)) {
    throw httpError(403, 'You can only cancel your own requests.');
  }
  applyStatus(request, 'cancelled', 'Cancelled by the student.', req.user._id);
  await request.save();
  res.json({ request });
}

// ======================= STUDENT (owner) or ADMIN =======================

// GET /api/requests/:id   one request with its timeline: its student or an admin
async function getRequest(req, res) {
  const request = await withDetails(DocumentRequest.findById(req.params.id));
  if (!request) throw httpError(404, 'This request no longer exists.');
  const isOwner = request.student && request.student.id === req.user.id;
  if (!isOwner && req.user.role !== 'admin') throw httpError(403, 'You can only see your own requests.');
  res.json({ request });
}

// ======================= ADMIN =======================

// GET /api/requests?status=open|all|pending|...&type=transcript&search=amira
//   status 'open' (default) = pending + in progress + ready
async function listRequests(req, res) {
  const filter = {};
  const status = req.query.status || 'open';
  if (status === 'open') filter.status = { $in: OPEN_STATUSES };
  else if (status !== 'all') filter.status = status;
  if (req.query.type) filter.type = req.query.type;

  // Search by the student's name or email: find those students first, then their requests.
  const search = (req.query.search || '').trim();
  if (search) {
    const safe = escapeRegex(search);
    const students = await User.find({
      role: 'student',
      $or: ['firstName', 'lastName', 'email'].map((field) => ({ [field]: { $regex: safe, $options: 'i' } })),
    });
    filter.student = { $in: students.map((s) => s._id) };
  }

  const requests = await withDetails(DocumentRequest.find(filter).sort({ createdAt: -1 }));
  res.json({ requests });
}

// PATCH /api/requests/:id/status   body { status, note }
// The note is optional, except for a rejection (it is the reason the student reads).
async function changeStatus(req, res) {
  const { status } = req.body;
  const note = (req.body.note || '').trim();

  if (status === 'cancelled') throw httpError(400, 'Only the student can cancel a request.');
  if (status === 'rejected' && !note) throw httpError(400, 'Please give a reason for the rejection.');

  const request = await DocumentRequest.findById(req.params.id);
  if (!request) throw httpError(404, 'This request no longer exists.');

  applyStatus(request, status, note, req.user._id);
  if (status === 'rejected') request.rejectReason = note;
  else request.adminNote = note;
  await request.save();

  const [title, message] = statusMessage(request);
  await notify(request.student, title, message, `/requests/${request.id}`);

  res.json({ request: await withDetails(DocumentRequest.findById(request._id)) });
}

module.exports = { createRequest, myRequests, cancelRequest, getRequest, listRequests, changeStatus };
