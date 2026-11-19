// requestService.js  (Module 3 – Requests & Absences)
// Document requests + absence justifications. Pages never use localStorage directly.
// Absence COUNTS live in the shared courseService (src/services/courseService.js).
//
// Suggested shapes:
// requests:       { id, userId, documentType: 'enrollment_certificate' | 'transcript' | ..., date,
//                   status: 'pending' | 'in_progress' | 'ready' | 'rejected' }
// justifications: { id, userId, courseId, absenceDate, proof (file name / base64), reason,
//                   status: 'pending' | 'approved' | 'rejected' }

import { readCollection, fakeDelay } from '../../../services/storage';

// Example: the requests of one student.
export async function getMyRequests(userId) {
  await fakeDelay();
  return readCollection('requests').filter((r) => r.userId === userId);
}

// TODO: createRequest, updateRequestStatus (admin), getAllRequests (admin),
//       submitJustification, reviewJustification (admin)...
