// requestService.js  (Module 3 – Requests & Absences)
// Document requests (certificates, transcripts...), through the API
// (backend/controllers/requestController.js). The SERVER checks the status flow and sends
// the notifications (to the admins for a new request, to the student for every change).
//
// Request shape used by the pages:
// { id, studentId, studentName, type, otherText, language, copies, comment, status,
//   adminNote, rejectReason, createdAt,
//   history: [{ status, date, note, byName }] }   oldest first

import { api } from '../../../services/api';
import { REQUEST_TRANSITIONS, OPEN_STATUSES } from '../../../services/config';
import { fullName, idOf } from '../../../services/userService';

// The flow comes from the server (config/rules.js), re-exported for the pages.
export { REQUEST_TRANSITIONS, OPEN_STATUSES };

// Text of the admin buttons for each next status.
export const ACTION_LABELS = {
  in_progress: 'Start processing',
  ready: 'Mark as ready',
  collected: 'Mark as collected',
  rejected: 'Reject',
};

// The normal life of a request, shown as steps on each card.
export const REQUEST_STEPS = ['pending', 'in_progress', 'ready', 'collected'];

// Can the request go from its current status to newStatus? (built from the server's flow)
export function canMoveTo(request, newStatus) {
  return REQUEST_TRANSITIONS[request.status].includes(newStatus);
}

// The next statuses an ADMIN can choose (only the student cancels).
export function getAdminActions(request) {
  return REQUEST_TRANSITIONS[request.status].filter((status) => status !== 'cancelled');
}

// One API request -> one page request.
function toRequest(r) {
  return {
    ...r,
    studentId: idOf(r.student),
    studentName: typeof r.student === 'object' && r.student ? fullName(r.student) : '',
    history: r.history.map((step) => ({ ...step, byName: step.by ? fullName(step.by) : '' })),
  };
}

// ---------- Student ----------

export async function getMyRequests() {
  const { requests } = await api.get('/requests/mine');
  return requests.map(toRequest);
}

// data: { type, otherText, language, copies, comment }
export async function createRequest(data) {
  const { request } = await api.post('/requests', data);
  return toRequest(request);
}

// Only my own request, only while it is pending (the server checks the flow).
export async function cancelRequest(requestId) {
  const { request } = await api.patch(`/requests/${requestId}/cancel`);
  return toRequest(request);
}

// ---------- Student (owner) or admin ----------

// One request with its timeline, for its own page (/requests/:id).
export async function getRequest(id) {
  const { request } = await api.get(`/requests/${id}`);
  return toRequest(request);
}

// ---------- Admin ----------

// filters: { status: 'open' | 'all' | 'pending' | ..., type, search } -> filtered by the SERVER
export async function getAllRequests(filters = { status: 'all' }) {
  const params = new URLSearchParams();
  params.append('status', filters.status || 'all');
  if (filters.type) params.append('type', filters.type);
  if (filters.search && filters.search.trim()) params.append('search', filters.search.trim());
  const { requests } = await api.get(`/requests?${params.toString()}`);
  return requests.map(toRequest);
}

// Move a request to its next status. note: optional, except for a rejection (the reason).
export async function changeRequestStatus(requestId, newStatus, note) {
  const { request } = await api.patch(`/requests/${requestId}/status`, { status: newStatus, note });
  return toRequest(request);
}
