// routes/justificationRoutes.js  -> /api/justifications  (Module 3 – Absences)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { uploadProof } = require('../middleware/upload');
const { text, oneOf, date, id } = require('../utils/fields');
const c = require('../controllers/justificationController');

const router = express.Router();
router.use(auth);

const REASONS = ['medical', 'family', 'university', 'other'];

// The fields of the form. optional = true for an edit: only the fields sent are changed.
const formRules = (optional) => ({
  courseId: id({ message: 'Choose one of your courses.', optional }),
  date: date({ message: 'Choose the date of the absence.', optional }),
  reason: oneOf(REASONS, { message: 'Choose a reason.', optional }),
  details: text({ max: 300, label: 'Details' }),
});
const changeRules = {
  ...formRules(true),
  status: oneOf(['approved', 'rejected'], { message: 'The decision is approved or rejected.', optional: true }),
  rejectReason: text({ max: 200, label: 'Reason' }),
};

// uploadProof (multer) runs BEFORE validate: it is what reads the fields of a multipart form.
const proof = uploadProof.single('proof'); // image or PDF

router.get('/', requireRole('admin'), c.listJustifications); //           ?status&course&search&page
router.post('/', requireRole('student'), proof, validate(formRules(false)), c.createJustification);
router.get('/mine', requireRole('student'), c.myJustifications); //       ?page

// Its student or an admin: checked in the controller, because it depends on the justification.
router.get('/:id', c.getJustification);
router.get('/:id/proof', c.getProof); //                                  the private file
router.patch('/:id', proof, validate(changeRules), c.updateJustification); // decision, or edit
router.delete('/:id', c.deleteJustification); //                          rejected only

module.exports = router;
