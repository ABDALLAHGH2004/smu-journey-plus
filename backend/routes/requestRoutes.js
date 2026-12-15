// routes/requestRoutes.js  -> /api/requests  (Module 3 – Document requests)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, integer } = require('../utils/fields');
const { DOC_TYPES, STATUSES } = require('../models/DocumentRequest');
const c = require('../controllers/requestController');

const router = express.Router();
router.use(auth);

// The fields of the form. optional = true for an edit: only the fields sent are changed.
const formRules = (optional) => ({
  type: oneOf(DOC_TYPES, { message: 'Choose a document.', optional }),
  otherText: text({ max: 80, label: 'Document' }),
  language: oneOf(['fr', 'en'], { message: 'Choose French or English.', optional: true }),
  copies: integer({ min: 1, max: 3, message: 'You can ask for 1 to 3 copies.', optional: true }),
  comment: text({ max: 300, label: 'Comment' }),
});
const changeRules = {
  ...formRules(true),
  status: oneOf(STATUSES, { message: 'Unknown status.', optional: true }),
  note: text({ max: 200, label: 'Note' }),
};

router.get('/', requireRole('admin'), c.listRequests); //                          queue: ?status&type&search&page
router.post('/', requireRole('student'), validate(formRules(false)), c.createRequest);
router.get('/mine', requireRole('student'), c.myRequests); //                      ?page

// Its student or an admin: checked in the controller, because it depends on the request.
router.get('/:id', c.getRequest);
router.patch('/:id', validate(changeRules), c.updateRequest); //                   new status, or edit
router.delete('/:id', c.deleteRequest); //                                         closed only

module.exports = router;
