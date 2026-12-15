// absenceService.js  (Module 3 – Requests & Absences)
// Absence justifications, through the API (backend/controllers/justificationController.js).
// The student sends a proof (image or PDF, kept in a PRIVATE folder of the server); the admin
// approves it (the server removes one absence) or rejects it with a reason.
//
// Justification shape used by the pages:
// { id, studentId, studentName, courseId, course: { code, name }, absenceDate, reason, details,
//   proof: { name, isImage }, status: 'pending' | 'approved' | 'rejected',
//   decisionNote (the reject reason), reviewedAt, createdAt }

import { api, getFile, toQuery, mapPage } from '../../../services/api';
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
    // the review modal shows an image, and opens a PDF in a new tab
    proof: { name: j.proofName, isImage: !j.proofFile.endsWith('.pdf') },
  };
}

// ---------- Student ----------

// Newest first, 10 per page. -> { items, page, pages, total }
export async function getMyJustifications(page = 1) {
  return mapPage(await api.get(`/justifications/mine${toQuery({ page })}`), toJustification);
}

// The form is sent as FormData because it contains a file.
function toFormData(data) {
  const form = new FormData();
  form.append('courseId', data.courseId);
  form.append('date', data.absenceDate);
  form.append('reason', data.reason);
  form.append('details', data.details || '');
  if (data.proofFile) form.append('proof', data.proofFile);
  return form;
}

// data: { courseId, absenceDate, reason, details, proofFile (a File) }
export async function submitJustification(data) {
  const { justification } = await api.post('/justifications', toFormData(data));
  return toJustification(justification);
}

// Correct it while it is pending. Without a new proofFile, the server keeps the first proof.
export async function updateJustification(id, data) {
  const { justification } = await api.patch(`/justifications/${id}`, toFormData(data));
  return toJustification(justification);
}

// Only a rejected one (the server refuses the others); its proof file is deleted too.
export async function deleteJustification(id) {
  await api.del(`/justifications/${id}`);
}

// ---------- Admin ----------

// filters: { status: 'pending' | 'approved' | 'rejected' | 'all', course (its id), search, page }
// -> { items, page, pages, total }, filtered by the SERVER
export async function getAllJustifications(filters) {
  return mapPage(await api.get(`/justifications${toQuery(filters)}`), toJustification);
}

// The server removes one absence (never below 0) and notifies the student.
// -> { justification, absences (the new count) }
export async function approveJustification(id) {
  const { justification, absences } = await api.patch(`/justifications/${id}`, { status: 'approved' });
  return { justification: toJustification(justification), absences };
}

// A reason is required (the student reads it in the notification).
export async function rejectJustification(id, reason) {
  const { justification } = await api.patch(`/justifications/${id}`, {
    status: 'rejected',
    rejectReason: reason,
  });
  return toJustification(justification);
}

// ---------- The proof file (its student or an admin) ----------

// A temporary address of the proof, for an <img>. The server checks who is asking.
export async function getProofUrl(justificationId) {
  return getFile(`/justifications/${justificationId}/proof`);
}

// Open the proof in a new tab. The empty tab is opened FIRST, during the click: browsers block
// a tab opened later (after the download) as a pop-up.
export async function openProof(justificationId) {
  const tab = window.open('', '_blank');
  try {
    const url = await getProofUrl(justificationId);
    if (tab) tab.location.href = url;
    // The tab has the file after a minute at most: free the memory.
    setTimeout(() => URL.revokeObjectURL(url), 60 * 1000);
  } catch (error) {
    if (tab) tab.close();
    throw error; // the page shows the message
  }
}
