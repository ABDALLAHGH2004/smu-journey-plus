// config/rules.js
// EVERY rule of the app in ONE file. The server uses it to check every request, and
// GET /api/config sends it to the browser, so the pages show exactly the same numbers.
// Change a number here -> it changes everywhere (server checks AND pages).

// ======================= MedTech grading rule =======================
// A course grade (out of 100) has 3 possible outcomes:
//   below 45      -> FAIL: the course is not passed
//   45 to 49.9    -> PASSED, but WITHOUT full credit
//   50 and above  -> PASSED WITH FULL CREDIT
const PASS_GRADE = 45;
const FULL_CREDIT_GRADE = 50;

// Letter scale (out of 100), highest first: the first line where score >= min is the letter.
// TEMPORARY until we get MedTech's official table (A to D+ = usual US scale,
// then D = full credit (50), D- = passed (45), F = fail).
const GRADE_SCALE = [
  { letter: 'A', min: 93 },
  { letter: 'A-', min: 90 },
  { letter: 'B+', min: 87 },
  { letter: 'B', min: 83 },
  { letter: 'B-', min: 80 },
  { letter: 'C+', min: 77 },
  { letter: 'C', min: 73 },
  { letter: 'C-', min: 70 },
  { letter: 'D+', min: 67 },
  { letter: 'D', min: FULL_CREDIT_GRADE },
  { letter: 'D-', min: PASS_GRADE },
  { letter: 'F', min: 0 },
];

// ======================= Document requests =======================
// Which status can come after which. Read it as: "from pending, a request can go to
// in_progress, rejected or cancelled".
//   pending -> in_progress -> ready -> collected
//   pending / in_progress -> rejected   (admin, a reason is required)
//   pending -> cancelled                (the student)
const REQUEST_TRANSITIONS = {
  pending: ['in_progress', 'rejected', 'cancelled'],
  in_progress: ['ready', 'rejected'],
  ready: ['collected'],
  collected: [],
  rejected: [],
  cancelled: [],
};

// "Still being handled" (dashboards, the admin's default filter).
const OPEN_STATUSES = ['pending', 'in_progress', 'ready'];

// ======================= Office hours =======================
const BOOKING_RULES = {
  MIN_HOURS_BEFORE: 2, // book or cancel at least 2 hours before the slot
  MAX_UPCOMING_PER_PROFESSOR: 2, // max upcoming meetings of one student with one professor
  DAYS_AHEAD: 14, // students can book in the next 2 weeks
};

// ======================= Files =======================
// Biggest photo (Lost & Found) or absence proof accepted. Change ONLY this number:
// multer, the error messages and the forms all follow it.
const MAX_UPLOAD_MB = 5;
const MAX_UPLOAD_SIZE = MAX_UPLOAD_MB * 1024 * 1024; // the same limit in bytes (file sizes are in bytes)

// The ONLY file types accepted, and the extension WE give to each one when we save it.
// The user's own extension is never kept: "page.html" announced as an image is saved as ".jpg",
// so a browser can only show it as a (broken) picture, never run it as a web page.
const IMAGE_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const PROOF_TYPES = { ...IMAGE_TYPES, 'application/pdf': '.pdf' };

module.exports = {
  PASS_GRADE,
  FULL_CREDIT_GRADE,
  GRADE_SCALE,
  REQUEST_TRANSITIONS,
  OPEN_STATUSES,
  BOOKING_RULES,
  MAX_UPLOAD_MB,
  MAX_UPLOAD_SIZE,
  IMAGE_TYPES,
  PROOF_TYPES,
};
