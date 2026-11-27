// absenceService.js  (Module 3 – Requests & Absences)
// Absence justifications: the student sends a proof, the admin approves or rejects it.
// The absence COUNTS live in the shared courseService: approving a justification calls
// updateAbsences() there to remove one absence.
//
// Justification shape:
// { id, studentId, courseId, absenceDate ('YYYY-MM-DD'), reason, details,
//   proof: { name, type, data }, status: 'pending' | 'approved' | 'rejected',
//   createdAt (ISO), decisionNote, reviewedAt (ISO or null) }

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';
import { getAllCourses, getCourseById, updateAbsences } from '../../../services/courseService';
import { todayString } from '../constants';

const COLLECTION = 'absenceJustifications';

// Proofs are saved as base64 text, and localStorage is small (about 5 MB):
// if it is full the browser throws, and we replace that with a clear message.
function saveJustifications(list) {
  try {
    writeCollection(COLLECTION, list);
  } catch {
    throw new Error('Storage is full. Try a smaller proof file.');
  }
}

function sortNewestFirst(list) {
  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// Adds the course info to each justification (like a JOIN in SQL), so the pages can show
// "CS331 – Database Management Systems" without loading the courses themselves.
async function withCourses(list) {
  const courses = await getAllCourses();
  return list.map((j) => {
    const course = courses.find((c) => c.id === j.courseId);
    return { ...j, course: course ? { code: course.code, name: course.name } : { code: '?', name: 'Unknown course' } };
  });
}

// Only an admin may approve or reject, and only a pending justification.
// Returns the list and the justification so the caller can update it.
function findForReview(id, actingUser) {
  if (actingUser.role !== 'admin') {
    throw new Error('Only an administrator can review justifications.');
  }
  const list = readCollection(COLLECTION);
  const justification = list.find((j) => j.id === id);
  if (!justification) throw new Error('This justification no longer exists.');
  if (justification.status !== 'pending') throw new Error('This justification was already reviewed.');
  return { list, justification };
}

// ---------- Student ----------

export async function getMyJustifications(studentId) {
  const mine = readCollection(COLLECTION).filter((j) => j.studentId === studentId);
  return sortNewestFirst(await withCourses(mine));
}

// data: { courseId, absenceDate, reason, details, proof }
export async function submitJustification(data, studentId) {
  await fakeDelay();
  // 'YYYY-MM-DD' texts can be compared directly.
  if (!data.absenceDate || data.absenceDate > todayString()) {
    throw new Error('The date of the absence cannot be in the future.');
  }
  if (!data.proof) throw new Error('Please add a proof (image or PDF).');

  const course = await getCourseById(data.courseId);
  if (!course || course.studentId !== studentId) throw new Error('Choose one of your courses.');
  if (course.absences === 0) throw new Error(`You have no absence to justify in ${course.code}.`);

  const list = readCollection(COLLECTION);
  // Same course + same date already sent (and not rejected) -> refuse the duplicate.
  const duplicate = list.some(
    (j) =>
      j.studentId === studentId &&
      j.courseId === data.courseId &&
      j.absenceDate === data.absenceDate &&
      j.status !== 'rejected'
  );
  if (duplicate) throw new Error('You already sent a justification for this course and date.');

  const justification = {
    ...data,
    id: generateId('just'),
    studentId,
    status: 'pending',
    createdAt: new Date().toISOString(),
    decisionNote: '',
    reviewedAt: null,
  };
  saveJustifications([...list, justification]);
  return justification;
}

// ---------- Admin ----------

export async function getAllJustifications() {
  return sortNewestFirst(await withCourses(readCollection(COLLECTION)));
}

// Approve: the student loses one absence in that course (updateAbsences never goes below 0).
// Returns { justification, course } so the page can show the new count.
export async function approveJustification(id, note, actingUser) {
  await fakeDelay();
  const { list, justification } = findForReview(id, actingUser);

  const course = await getCourseById(justification.courseId);
  const updatedCourse = await updateAbsences(course.id, course.absences - 1);

  const updated = {
    ...justification,
    status: 'approved',
    decisionNote: note.trim(),
    reviewedAt: new Date().toISOString(),
  };
  saveJustifications(list.map((j) => (j.id === id ? updated : j)));
  return { justification: updated, course: updatedCourse };
}

// Reject: a reason is required (the student reads it in the notification).
export async function rejectJustification(id, reason, actingUser) {
  await fakeDelay();
  if (!reason.trim()) throw new Error('Please give a reason for the rejection.');
  const { list, justification } = findForReview(id, actingUser);

  const updated = {
    ...justification,
    status: 'rejected',
    decisionNote: reason.trim(),
    reviewedAt: new Date().toISOString(),
  };
  saveJustifications(list.map((j) => (j.id === id ? updated : j)));
  return updated;
}

// ---------- Open a proof in a new tab ----------
// Chrome blocks opening a "data:" PDF directly in a new tab. So we turn the file into a Blob
// (fetch() can read both a "data:..." text and a normal path) and open a temporary blob: URL.
export async function openProof(proof) {
  const response = await fetch(proof.data);
  const blob = await response.blob();
  window.open(URL.createObjectURL(blob), '_blank');
}
