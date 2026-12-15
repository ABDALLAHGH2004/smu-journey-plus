// routes/newsRoutes.js  -> /api/news

const express = require('express');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/requireRole');
const c = require('../controllers/newsController');

const router = express.Router();
router.use(auth);

router.get('/', c.listNews); //                                 ?limit=3
router.get('/:id', c.getNews);
router.post('/', requireRole('admin'), c.createNews); //        notifies every student
router.delete('/:id', requireRole('admin'), c.deleteNews);

module.exports = router;
