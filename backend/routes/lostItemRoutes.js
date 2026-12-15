// routes/lostItemRoutes.js  -> /api/lost-items  (Module 1 – Lost & Found)
// Every route needs a logged-in user (router.use(auth) runs before all of them).
// Who may edit / delete is checked in the controller (owner or admin).

const express = require('express');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadPhoto } = require('../middleware/upload');
const { text, oneOf, date } = require('../utils/fields');
const { CATEGORIES } = require('../models/LostItem');
const c = require('../controllers/lostItemController');

const router = express.Router();
router.use(auth);

// The fields of the form. optional = true for an edit: only the fields sent are changed.
const formRules = (optional) => ({
  type: oneOf(['lost', 'found'], { message: 'Choose lost or found.', optional }),
  title: text({ required: optional ? undefined : 'Title is required.', max: 80, label: 'Title' }),
  description: text({ max: 500, label: 'Description' }),
  category: oneOf(CATEGORIES, { message: 'Choose a category.', optional }),
  place: text({ required: optional ? undefined : 'Choose a place.', max: 80, label: 'Place' }),
  date: date({ message: 'Choose a valid date.', optional }),
  finder: text({ max: 100, label: 'Who found it' }),
  removePhoto: oneOf(['true', 'false'], { message: 'removePhoto is true or false.', optional: true }),
});
const changeRules = {
  ...formRules(true),
  status: oneOf(['returned'], { message: 'The only possible change is "returned".', optional: true }),
  returnedTo: text({ max: 100, label: 'Who got it back' }),
};

// uploadPhoto (multer) runs BEFORE validate: it is what reads the fields of a multipart form.
const photo = uploadPhoto.single('photo');

router.get('/', c.listItems); //                                     ?type&category&place&search&mine&page
router.post('/', photo, validate(formRules(false)), c.createItem); //  optional photo
router.get('/:id', c.getItem);
router.patch('/:id', photo, validate(changeRules), c.updateItem); //   returned, or edit (owner)
router.delete('/:id', c.deleteItem); //                                owner or admin

module.exports = router;
