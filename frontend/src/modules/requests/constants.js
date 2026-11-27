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

// Max proof size: 1 MB (proofs are saved as text in localStorage, which is small).
export const MAX_PROOF_SIZE = 1024 * 1024;

// Find the label of a value in one of the lists above: labelOf(LANGUAGES, 'fr') -> 'French'
export function labelOf(list, value) {
  const option = list.find((o) => o.value === value);
  return option ? option.label : value;
}

// Name of the requested document. For "other", the text the student typed.
// request -> 'Transcript' or 'Other: Internship certificate'
export function getDocLabel(request) {
  if (request.type === 'other') return `Other: ${request.otherType}`;
  return labelOf(DOC_TYPES, request.type);
}

// '2026-11-19' -> '19 Nov 2026'
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// '2026-11-19T10:30:00Z' -> '19 Nov 2026, 11:30' (used in the status timeline)
export function formatDateTime(date) {
  return new Date(date).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Today as 'YYYY-MM-DD' (the format of <input type="date">), in local time.
export function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
