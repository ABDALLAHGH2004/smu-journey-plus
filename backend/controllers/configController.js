// controllers/configController.js
// GET /api/config  (public: the app loads it before the login page)
// Sends the rules of config/rules.js to the browser, so the pages use the SAME numbers
// as the server: grading rule, letter scale, request status flow, booking rules, upload limit.

const rules = require('../config/rules');

function getConfig(req, res) {
  res.json({
    passGrade: rules.PASS_GRADE,
    fullCreditGrade: rules.FULL_CREDIT_GRADE,
    gradeScale: rules.GRADE_SCALE,
    requestTransitions: rules.REQUEST_TRANSITIONS,
    openStatuses: rules.OPEN_STATUSES,
    bookingRules: rules.BOOKING_RULES,
    maxUploadMb: rules.MAX_UPLOAD_MB,
    maxUploadSize: rules.MAX_UPLOAD_SIZE,
    imageTypes: Object.keys(rules.IMAGE_TYPES), // ['image/jpeg', 'image/png', ...]
    proofTypes: Object.keys(rules.PROOF_TYPES),
  });
}

module.exports = { getConfig };
