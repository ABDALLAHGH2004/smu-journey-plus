// controllers/requestController.js  (Module 3 – Document requests)
// Students ask for documents; the admin moves each request along the status flow.
// The flow (which status can follow which) is config/rules.js -> REQUEST_TRANSITIONS.

const DocumentRequest = require('../models/DocumentRequest');
const { notify, notifyRole } = require('../utils/notify');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { findStudentIds } = require('../utils/findStudents');
const { fullName, queryText } = require('../utils/text');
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
    // 409 = the request is correct, but the current state forbids it
    throw httpError(409, `A request that is "${request.status}" cannot become "${newStatus}".`);
  }
  request.status = newStatus;
  request.history.push({ status: newStatus, date: new Date(), note, by: userId });
}

// ======================= STUDENT =======================

// The text of "other" only makes sense for type = 'other'. Returns what to store.
function otherTextFor(type, otherText) {
  if (type !== 'other') return '';
  if (!otherText) throw httpError(400, 'Describe the document you need.');
  return otherText;
}

// POST /api/requests   body { type, otherText, language, copies, comment }
// (Types, lengths and 1 to 3 copies are already checked by validate(), see requestRoutes.js.)
async function createRequest(req, res) {
  const { type, otherText, language, copies, comment } = req.body;
  const request = await DocumentRequest.create({
    student: req.user._id,
    type,
    otherText: otherTextFor(type, otherText),
    language,
    copies,
    comment,
    status: 'pending',
    history: [{ status: 'pending', date: new Date(), note: '', by: req.user._id }],
  });

  await notifyRole(
    'admin',
    'New document request',
    `${fullName(req.user)} requested: ${docLabel(request)}.`,
    `/requests/${request.id}` // the bell opens this exact request
  );
  res.status(201).json({ request });
}

// GET /api/requests/mine?page=1   newest first
async function myRequests(req, res) {
  const mine = { student: req.user._id };
  res.json(await paginate(req, DocumentRequest, mine, (q) => withDetails(q.sort({ createdAt: -1 }))));
}

// ======================= STUDENT (owner) or ADMIN =======================

// Finds a request its student or an admin may read; stops with 404 or 403 otherwise.
async function findReadable(id, user) {
  const request = await withDetails(DocumentRequest.findById(id));
  if (!request) throw httpError(404, 'This request no longer exists.');
  const isOwner = !!request.student && request.student.id === user.id;
  if (!isOwner && user.role !== 'admin') throw httpError(403, 'You can only see your own requests.');
  return { request, isOwner };
}

// GET /api/requests/:id   one request with its timeline
async function getRequest(req, res) {
  const { request } = await findReadable(req.params.id, req.user);
  res.json({ request });
}

// PATCH /api/requests/:id   one URL, two uses:
//   body { status, note }                                   -> change the status
//   body { type, otherText, language, copies, comment }     -> its student corrects it (pending only)
async function updateRequest(req, res) {
  const { request, isOwner } = await findReadable(req.params.id, req.user);
  if (req.body.status) await changeStatus(request, req.body, req.user, isOwner);
  else await editRequest(request, req.body, isOwner);
  res.json({ request: await withDetails(DocumentRequest.findById(request._id)) });
}

async function editRequest(request, changes, isOwner) {
  if (!isOwner) throw httpError(403, 'Only the student can edit a request.');
  if (request.status !== 'pending') throw httpError(409, 'This request is already being processed: it can no longer be edited.');

  request.set(changes); // only the fields that were sent (see validate)
  request.otherText = otherTextFor(request.type, request.otherText);
  await request.save();
}

// Who can do what: the STUDENT cancels; the ADMIN does every other change.
// The note is optional, except for a rejection (it is the reason the student reads).
async function changeStatus(request, { status, note = '' }, user, isOwner) {
  if (status === 'cancelled') {
    if (!isOwner) throw httpError(403, 'Only the student can cancel a request.');
    applyStatus(request, 'cancelled', 'Cancelled by the student.', user._id);
    await request.save();
    return;
  }

  if (user.role !== 'admin') throw httpError(403, 'Only an administrator can change this status.');
  if (status === 'rejected' && !note) throw httpError(400, 'Please give a reason for the rejection.');
  applyStatus(request, status, note, user._id);
  if (status === 'rejected') request.rejectReason = note;
  else request.adminNote = note;
  await request.save();

  if (!request.student) return; // the account was deleted: nobody to notify
  const [title, message] = statusMessage(request);
  await notify(request.student._id, title, message, `/requests/${request.id}`);
}

// DELETE /api/requests/:id   its student or an admin, only once it is closed:
// a request somebody is still working on can't disappear.
async function deleteRequest(req, res) {
  const { request } = await findReadable(req.params.id, req.user);
  if (OPEN_STATUSES.includes(request.status)) {
    throw httpError(409, 'Only a closed request (collected, rejected or cancelled) can be deleted.');
  }
  await request.deleteOne();
  res.json({ message: 'Request deleted.' });
}

// ======================= ADMIN =======================

// GET /api/requests?status=open|all|pending|...&type=transcript&search=amira&page=1
//   status 'open' (default) = pending + in progress + ready
async function listRequests(req, res) {
  const filter = {};
  const status = queryText(req.query.status) || 'open';
  if (status === 'open') filter.status = { $in: OPEN_STATUSES };
  else if (status !== 'all') filter.status = status;
  if (req.query.type) filter.type = queryText(req.query.type);

  // Search by the student's name or email: find those students first, then their requests.
  const search = queryText(req.query.search);
  if (search) filter.student = { $in: await findStudentIds(search) };

  res.json(await paginate(req, DocumentRequest, filter, (q) => withDetails(q.sort({ createdAt: -1 }))));
}

module.exports = { createRequest, myRequests, getRequest, updateRequest, deleteRequest, listRequests };
