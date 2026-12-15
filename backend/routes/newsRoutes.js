// routes/newsRoutes.js  -> /api/news   (everyone reads, the admin writes)

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const validate = require('../middleware/validate');
const { text, oneOf, date } = require('../utils/fields');
const c = require('../controllers/newsController');

const router = express.Router();
router.use(auth);

const CATEGORIES = ['conference', 'student_life', 'research', 'announcement'];

// optional = true for an edit: only the fields sent are changed.
const formRules = (optional) => ({
  title: text({ required: optional ? undefined : 'Title is required.', max: 100, label: 'Title' }),
  category: oneOf(CATEGORIES, { message: 'Choose a category.', optional }),
  date: date({ message: 'Choose a valid date.', optional }),
  endDate: date({ message: 'Choose a valid end date.', optional: true }), // '' = one day
  summary: text({ required: optional ? undefined : 'Summary is required.', max: 300, label: 'Summary' }),
  body: text({ max: 3000, label: 'Full text' }),
});
const admin = requireRole('admin');

router.get('/', c.listNews); //                                         ?page&limit
router.post('/', admin, validate(formRules(false)), c.createNews); //   notifies every student
router.get('/:id', c.getNews);
router.patch('/:id', admin, validate(formRules(true)), c.updateNews);
router.delete('/:id', admin, c.deleteNews);

module.exports = router;
