// constants.js  (Module 3 – Requests & Absences)
// Lists and small helpers used by several components of this module.

// Documents a student can request. value = what we save, label = what we show.
export const DOC_TYPES = [
  { value: 'enrollment_certificate', label: 'Enrollment certificate' },
  { value: 'attendance_certificate', label: 'Attendance certificate' },
  { value: 'transcript', label: 'Transcript' },
  { value: 'internship_agreement', label: 'Internship agreement' },
  { value: 'other', label: 'Other' },
];

export const LANGUAGES = [
  { value: 'fr', label: 'French' },
  { value: 'en', label: 'English' },
];

// Reasons for an absence justification.
export const ABSENCE_REASONS = [
  { value: 'medical', label: 'Medical' },
  { value: 'family', label: 'Family' },
  { value: 'university', label: 'Official university activity' },
  { value: 'other', label: 'Other' },
];

// Find the label of a value in one of the lists above: labelOf(LANGUAGES, 'fr') -> 'French'
export function labelOf(list, value) {
  const option = list.find((o) => o.value === value);
  return option ? option.label : value;
}

// Name of the requested document. For "other", the text the student typed.
// request -> 'Transcript' or 'Other: Internship certificate'
export function getDocLabel(request) {
  if (request.type === 'other') return `Other: ${request.otherText}`;
  return labelOf(DOC_TYPES, request.type);
}
