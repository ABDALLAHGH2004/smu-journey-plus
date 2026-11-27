// requestSeed.js  (Module 3 – Requests & Absences)
// Initial fake data, written to localStorage by src/services/seed.js.
// Dates are computed from "now" so the demo always looks recent.

// ISO date-time "hoursAgo" hours in the past.
function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

// 'YYYY-MM-DD' "days" days in the past (local time), like <input type="date">.
function dayAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// ---------- Document requests ----------
// history: every status the request went through, oldest first. The last one = current status.
export const requestsSeed = [
  {
    id: 'r1',
    studentId: 'u1',
    type: 'transcript',
    otherType: '',
    language: 'en',
    copies: 2,
    comment: 'For a summer school application.',
    status: 'pending',
    createdAt: hoursAgo(20),
    history: [{ status: 'pending', date: hoursAgo(20), note: '' }],
    adminNote: '',
  },
  {
    id: 'r2',
    studentId: 'u1',
    type: 'internship_agreement',
    otherType: '',
    language: 'fr',
    copies: 3,
    comment: 'Internship at a software company in Tunis, from June to August.',
    status: 'in_progress',
    createdAt: hoursAgo(96),
    history: [
      { status: 'pending', date: hoursAgo(96), note: '' },
      { status: 'in_progress', date: hoursAgo(50), note: 'Waiting for the internship office to sign.' },
    ],
    adminNote: 'Waiting for the internship office to sign.',
  },
  {
    id: 'r3',
    studentId: 'u1',
    type: 'enrollment_certificate',
    otherType: '',
    language: 'fr',
    copies: 1,
    comment: '',
    status: 'ready',
    createdAt: hoursAgo(75),
    history: [
      { status: 'pending', date: hoursAgo(75), note: '' },
      { status: 'in_progress', date: hoursAgo(48), note: '' },
      { status: 'ready', date: hoursAgo(26), note: "Collect it at the registrar's office, ground floor." },
    ],
    adminNote: "Collect it at the registrar's office, ground floor.",
  },
  {
    id: 'r4',
    studentId: 'u2',
    type: 'attendance_certificate',
    otherType: '',
    language: 'en',
    copies: 1,
    comment: '',
    status: 'collected',
    createdAt: hoursAgo(14 * 24),
    history: [
      { status: 'pending', date: hoursAgo(14 * 24), note: '' },
      { status: 'in_progress', date: hoursAgo(13 * 24), note: '' },
      { status: 'ready', date: hoursAgo(12 * 24), note: '' },
      { status: 'collected', date: hoursAgo(10 * 24), note: '' },
    ],
    adminNote: '',
  },
  {
    id: 'r5',
    studentId: 'u2',
    type: 'other',
    otherType: 'Scholarship certificate',
    language: 'fr',
    copies: 1,
    comment: 'Needed for my national scholarship file.',
    status: 'rejected',
    createdAt: hoursAgo(8 * 24),
    history: [
      { status: 'pending', date: hoursAgo(8 * 24), note: '' },
      { status: 'rejected', date: hoursAgo(6 * 24), note: 'This certificate is issued by the Ministry, not by the university.' },
    ],
    adminNote: 'This certificate is issued by the Ministry, not by the university.',
  },
];

// ---------- Absence justifications ----------
// proof.data is a path to a sample file in public/sample-proofs/ for the seed,
// and a base64 text ("data:...") for the files students upload.
export const justificationsSeed = [
  {
    id: 'j1',
    studentId: 'u1',
    courseId: 'c3', // CS331
    absenceDate: dayAgo(3),
    reason: 'medical',
    details: 'Flu, the doctor gave me two days of rest.',
    proof: { name: 'medical-certificate.png', type: 'image/png', data: '/sample-proofs/medical-certificate.png' },
    status: 'pending',
    createdAt: hoursAgo(30),
    decisionNote: '',
    reviewedAt: null,
  },
  {
    id: 'j2',
    studentId: 'u1',
    courseId: 'c1', // CS210
    absenceDate: dayAgo(6),
    reason: 'university',
    details: 'I represented MedTech at the national robotics competition.',
    proof: { name: 'convocation.pdf', type: 'application/pdf', data: '/sample-proofs/convocation.pdf' },
    status: 'pending',
    createdAt: hoursAgo(5 * 24),
    decisionNote: '',
    reviewedAt: null,
  },
  {
    id: 'j3',
    studentId: 'u2',
    courseId: 'c11', // MATH348
    absenceDate: dayAgo(4),
    reason: 'medical',
    details: 'Dentist appointment (emergency).',
    proof: { name: 'medical-certificate.png', type: 'image/png', data: '/sample-proofs/medical-certificate.png' },
    status: 'pending',
    createdAt: hoursAgo(3 * 24),
    decisionNote: '',
    reviewedAt: null,
  },
  {
    id: 'j4',
    studentId: 'u2',
    courseId: 'c10', // GOV101
    absenceDate: dayAgo(15),
    reason: 'university',
    details: 'Student council meeting with the dean.',
    proof: { name: 'convocation.pdf', type: 'application/pdf', data: '/sample-proofs/convocation.pdf' },
    status: 'approved',
    createdAt: hoursAgo(14 * 24),
    decisionNote: 'Official activity, accepted.',
    reviewedAt: hoursAgo(12 * 24),
  },
  {
    id: 'j5',
    studentId: 'u1',
    courseId: 'c6', // MGMT101
    absenceDate: dayAgo(10),
    reason: 'other',
    details: 'The bus was very late.',
    proof: { name: 'medical-certificate.png', type: 'image/png', data: '/sample-proofs/medical-certificate.png' },
    status: 'rejected',
    createdAt: hoursAgo(9 * 24),
    decisionNote: 'Transport delays are not a valid reason. The proof does not match the reason.',
    reviewedAt: hoursAgo(8 * 24),
  },
];
