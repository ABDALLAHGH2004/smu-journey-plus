// examForm.js  (Module 4 – Exams)
// The rules of the exam form, used by "New exam" (AdminExams) and "Edit exam" (ExamFormModal).
// The server checks them again, plus the room clash and the capacity.

import { hoursUntil } from '../../../utils/dates';

// Returns one message per invalid field: {} = everything is fine.
// needsCourse: false when editing (the course of an exam can't change).
export function validateExam(form, needsCourse = true) {
  const errors = {};
  if (needsCourse && !form.courseId) errors.courseId = 'Choose a course.';
  if (!form.roomId) errors.roomId = 'Choose a room.';
  if (!form.date) errors.date = 'Choose a date.';
  if (!form.start) errors.start = 'Choose a start time.';
  if (!form.end) errors.end = 'Choose an end time.';
  // 'HH:MM' texts can be compared directly
  else if (form.start && form.end <= form.start) errors.end = 'The end must be after the start.';
  if (form.date && form.start && hoursUntil(form.date, form.start) <= 0) errors.date = 'The exam cannot be in the past.';
  return errors;
}
