// controllers/newsController.js
// Campus news: everyone reads; the admin adds (every student is notified) and deletes.

const News = require('../models/News');
const User = require('../models/User');
const Notification = require('../models/Notification');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { DATE_PATTERN } = require('../utils/time');

// GET /api/news?page=1&limit=9   newest event first
async function listNews(req, res) {
  res.json(await paginate(req, News, {}, (q) => q.sort({ date: -1, createdAt: -1 })));
}

// GET /api/news/:id
async function getNews(req, res) {
  const news = await News.findById(req.params.id);
  if (!news) throw httpError(404, 'This news item no longer exists.');
  res.json({ news });
}

// POST /api/news   (admin)   body { title, category, date, endDate, summary, body }
async function createNews(req, res) {
  const { title, category, date, summary, body } = req.body;
  const endDate = req.body.endDate || '';
  if (!DATE_PATTERN.test(date || '')) throw httpError(400, 'Date is required.');
  if (endDate && (!DATE_PATTERN.test(endDate) || endDate < date)) {
    throw httpError(400, 'The end date must be after the start date.');
  }

  const news = await News.create({ title, category, date, endDate, summary, body, createdBy: req.user._id });

  // One notification per student, inserted in ONE database call (insertMany).
  const students = await User.find({ role: 'student' }, '_id');
  await Notification.insertMany(
    students.map((s) => ({ user: s._id, title: 'Campus news', message: news.title, link: `/news/${news.id}` }))
  );

  res.status(201).json({ news, notified: students.length });
}

// DELETE /api/news/:id   (admin)
async function deleteNews(req, res) {
  const news = await News.findByIdAndDelete(req.params.id);
  if (!news) throw httpError(404, 'News not found.');
  res.json({ message: 'News deleted.' });
}

module.exports = { listNews, getNews, createNews, deleteNews };
