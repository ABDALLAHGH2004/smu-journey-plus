// config.js
// The rules of the app, received from the server (GET /api/config -> backend/config/rules.js).
// The browser never has its own copy of a rule: the server is the ONE source.
//
// How it works: main.jsx calls loadConfig() BEFORE showing the app. loadConfig() fills the
// variables below. They are exported with "export let": the other files import them like
// constants (import { PASS_GRADE } from './config') and, thanks to ES module "live bindings",
// they always see the value filled by loadConfig().

import { api } from './api.js';

// ---------- Grading (MedTech rule) ----------
export let PASS_GRADE; //        45: below = fail
export let FULL_CREDIT_GRADE; // 50: from here = passed with full credit
export let GRADE_SCALE; //       [{ letter: 'A', min: 93 }, ...] highest first

// ---------- Document requests ----------
export let REQUEST_TRANSITIONS; // { pending: ['in_progress', 'rejected', 'cancelled'], ... }
export let OPEN_STATUSES; //       ['pending', 'in_progress', 'ready']

// ---------- Office hours ----------
export let BOOKING_RULES; // { MIN_HOURS_BEFORE: 2, MAX_UPCOMING_PER_PROFESSOR: 2, DAYS_AHEAD: 14 }

// ---------- Files ----------
export let MAX_UPLOAD_MB; //   max size of a photo or proof in MB (shown in the messages)
export let MAX_UPLOAD_SIZE; // the same limit in bytes (compared with file.size)
export let IMAGE_TYPES; //     ['image/jpeg', 'image/png', ...] accepted photos
export let PROOF_TYPES; //     the same + 'application/pdf'

// Puts the server's answer into the variables above.
// Also used by checkCalculator.js (the node test), which reads backend/config/rules.js directly.
export function setConfig(config) {
  PASS_GRADE = config.passGrade;
  FULL_CREDIT_GRADE = config.fullCreditGrade;
  GRADE_SCALE = config.gradeScale;
  REQUEST_TRANSITIONS = config.requestTransitions;
  OPEN_STATUSES = config.openStatuses;
  BOOKING_RULES = config.bookingRules;
  MAX_UPLOAD_MB = config.maxUploadMb;
  MAX_UPLOAD_SIZE = config.maxUploadSize;
  IMAGE_TYPES = config.imageTypes;
  PROOF_TYPES = config.proofTypes;
}

// Called once by main.jsx when the app starts.
export async function loadConfig() {
  setConfig(await api.get('/config'));
}
