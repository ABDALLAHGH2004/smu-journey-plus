// requestService.js  (Module 3 – Requests & Absences)
// Document requests (certificates, transcripts...). Pages never use localStorage directly.
// Every function is async (returns a Promise) like a real API.
//
// Request shape:
// { id, studentId, type, otherType (text, only for type 'other'), language: 'fr' | 'en',
//   copies (1–3), comment, status, createdAt (ISO), history: [{ status, date, note }], adminNote }

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';
import { getDocLabel } from '../constants';

const COLLECTION = 'requests';

// ---------- The status flow ----------
// The ONLY place that says which status can come after which.
// Read it as: "from pending, the request can go to in_progress, rejected or cancelled".
//   pending -> in_progress -> ready -> collected
//   pending / in_progress -> rejected (by the admin, reason required)
//   pending -> cancelled (by the student)
export const REQUEST_TRANSITIONS = {
  pending: ['in_progress', 'rejected', 'cancelled'],
  in_progress: ['ready', 'rejected'],
  ready: ['collected'],
  collected: [],
  rejected: [],
  cancelled: [],
};

// "Still being handled" statuses (used for the dashboard numbers and the admin's default filter).
export const OPEN_STATUSES = ['pending', 'in_progress', 'ready'];

// Text of the admin buttons for each next status.
export const ACTION_LABELS = {
  in_progress: 'Start processing',
  ready: 'Mark as ready',
  collected: 'Mark as collected',
  rejected: 'Reject',
};

// Can the request go from its current status to newStatus?
export function canMoveTo(request, newStatus) {
  return REQUEST_TRANSITIONS[request.status].includes(newStatus);
}

// The next statuses an ADMIN can choose (the student is the only one who cancels).
export function getAdminActions(request) {
  return REQUEST_TRANSITIONS[request.status].filter((status) => status !== 'cancelled');
}

// Title + message of the notification sent to the student after a status change.
// Uses the request AFTER the change (its status and adminNote).
export function getStatusNotification(request) {
  const doc = getDocLabel(request);
  const note = request.adminNote ? ` Note: ${request.adminNote}` : '';
  const messages = {
    in_progress: ['Request in progress', `Your request "${doc}" is being processed.${note}`],
    ready: ['Request ready', `Your document "${doc}" is ready to collect.${note}`],
    collected: ['Request collected', `You collected "${doc}". This request is now closed.`],
    rejected: ['Request rejected', `Your request "${doc}" was rejected. Reason: ${request.adminNote}`],
  };
  const [title, message] = messages[request.status];
  return { title, message };
}

// ---------- Private helpers ----------

function saveRequests(requests) {
  writeCollection(COLLECTION, requests);
}

// Newest first.
function sortNewestFirst(requests) {
  return requests.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// Checks the flow, then returns a COPY of the request with the new status
// and one more line in its history. Throws if the move is not allowed.
function applyStatus(request, newStatus, note) {
  if (!canMoveTo(request, newStatus)) {
    throw new Error(`A request that is "${request.status}" cannot become "${newStatus}".`);
  }
  const now = new Date().toISOString();
  return {
    ...request,
    status: newStatus,
    history: [...request.history, { status: newStatus, date: now, note }],
  };
}

// ---------- Student ----------

export async function getMyRequests(studentId) {
  await fakeDelay();
  return sortNewestFirst(readCollection(COLLECTION).filter((r) => r.studentId === studentId));
}

// data: { type, otherType, language, copies, comment }
export async function createRequest(data, studentId) {
  await fakeDelay();
  // The form checks these too, but the service must never trust the page.
  if (data.type === 'other' && !data.otherType.trim()) {
    throw new Error('Describe the document you need.');
  }
  if (data.copies < 1 || data.copies > 3) {
    throw new Error('You can ask for 1 to 3 copies.');
  }
  const now = new Date().toISOString();
  const request = {
    ...data,
    id: generateId('req'),
    studentId,
    status: 'pending',
    createdAt: now,
    history: [{ status: 'pending', date: now, note: '' }],
    adminNote: '',
  };
  saveRequests([...readCollection(COLLECTION), request]);
  return request;
}

// Only the student who made the request, and only while it is pending (the flow checks that).
export async function cancelRequest(requestId, studentId) {
  await fakeDelay();
  const requests = readCollection(COLLECTION);
  const request = requests.find((r) => r.id === requestId);
  if (!request || request.studentId !== studentId) {
    throw new Error('You can only cancel your own requests.');
  }
  const updated = applyStatus(request, 'cancelled', 'Cancelled by the student.');
  saveRequests(requests.map((r) => (r.id === requestId ? updated : r)));
  return updated;
}

// ---------- Admin ----------

export async function getAllRequests() {
  await fakeDelay();
  return sortNewestFirst(readCollection(COLLECTION));
}

// Move a request to its next status. note is optional, except for a rejection (the reason).
// actingUser: the logged-in user. Only an admin may do this.
export async function changeRequestStatus(requestId, newStatus, note, actingUser) {
  await fakeDelay();
  if (actingUser.role !== 'admin') {
    throw new Error('Only an administrator can process requests.');
  }
  if (newStatus === 'cancelled') {
    throw new Error('Only the student can cancel a request.');
  }
  const cleanNote = note.trim();
  if (newStatus === 'rejected' && !cleanNote) {
    throw new Error('Please give a reason for the rejection.');
  }

  const requests = readCollection(COLLECTION);
  const request = requests.find((r) => r.id === requestId);
  if (!request) throw new Error('This request no longer exists.');

  const updated = { ...applyStatus(request, newStatus, cleanNote), adminNote: cleanNote };
  saveRequests(requests.map((r) => (r.id === requestId ? updated : r)));
  return updated;
}
