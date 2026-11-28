// absenceService.js  (Module 3 – Requests & Absences)
// Absence justifications, through the API (backend/controllers/justificationController.js).
// The student sends a proof (image or PDF, max 1 MB, saved in backend/uploads/); the admin
// approves it (the server removes one absence) or rejects it with a reason.
//
// Justification shape used by the pages:
// { id, studentId, studentName, courseId, course: { code, name }, absenceDate, reason, details,
//   proof: { name, url, data, type }, status: 'pending' | 'approved' | 'rejected',
//   decisionNote (the reject reason), reviewedAt, createdAt }

import { api } from '../../../services/api';
import { fullName, idOf } from '../../../services/userService';

// One API justification -> one page justification.
function toJustification(j) {
  return {
    ...j,
    studentId: idOf(j.student),
    studentName: typeof j.student === 'object' && j.student ? fullName(j.student) : 'Unknown student',
    courseId: idOf(j.course),
    course: j.course && typeof j.course === 'object' ? { code: j.course.code, name: j.course.name } : { code: '?', name: 'Unknown course' },
    absenceDate: j.date,
    decisionNote: j.rejectReason,
    // data = the URL, type = what kind of file: the review modal shows an image, opens a PDF
    proof: {
      name: j.proofName,
      url: j.proofUrl,
      data: j.proofUrl,
      type: j.proofUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/*',
    },
  };
}

// ---------- Student ----------

export async function getMyJustifications() {
  const { justifications } = await api.get('/justifications/mine');
  return justifications.map(toJustification);
}

// data: { courseId, absenceDate, reason, details, proofFile (a File) }
// Sent as FormData because it contains a file.
export async function submitJustification(data) {
  const form = new FormData();
  form.append('courseId', data.courseId);
  form.append('date', data.absenceDate);
  form.append('reason', data.reason);
  form.append('details', data.details || '');
  if (data.proofFile) form.append('proof', data.proofFile);
  const { justification } = await api.post('/justifications', form);
  return toJustification(justification);
}

// ---------- Admin ----------

export async function getAllJustifications() {
  const { justifications } = await api.get('/justifications');
  return justifications.map(toJustification);
}

// The server removes one absence (never below 0) and notifies the student.
// -> { justification, absences (the new count) }
export async function approveJustification(id) {
  const { justification, absences } = await api.patch(`/justifications/${id}/approve`);
  return { justification: toJustification(justification), absences };
}

// A reason is required (the student reads it in the notification).
export async function rejectJustification(id, reason) {
  const { justification } = await api.patch(`/justifications/${id}/reject`, { reason });
  return toJustification(justification);
}

// Open the proof in a new tab (it's a normal file served by the API: /uploads/...).
export function openProof(proof) {
  window.open(proof.url, '_blank', 'noopener');
}
