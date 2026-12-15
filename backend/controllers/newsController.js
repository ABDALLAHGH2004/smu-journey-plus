// controllers/newsController.js
// Campus news: everyone reads; the admin adds (every student is notified), edits and deletes.

const News = require('../models/News');
const httpError = require('../utils/httpError');
const paginate = require('../utils/paginate');
const { notifyRole } = require('../utils/notify');

// A multi-day event ends after it starts ('' = one day).
function checkDates(date, endDate) {
  if (endDate && endDate < date) throw httpError(400, 'The end date must be after the start date.');
}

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
  checkDates(req.body.date, req.body.endDate);
  const news = await News.create({ ...req.body, createdBy: req.user._id });
  const notified = await notifyRole('student', 'Campus news', news.title, `/news/${news.id}`);
  res.status(201).json({ news, notified });
}

// PATCH /api/news/:id   (admin)   same fields, all optional. Nobody is notified again: the
// notification the students already have opens this page, with the corrected text.
async function updateNews(req, res) {
  const news = await News.findById(req.params.id);
  if (!news) throw httpError(404, 'This news item no longer exists.');
  news.set(req.body);
  checkDates(news.date, news.endDate);
  await news.save();
  res.json({ news });
}

// DELETE /api/news/:id   (admin)
async function deleteNews(req, res) {
  const news = await News.findByIdAndDelete(req.params.id);
  if (!news) throw httpError(404, 'News not found.');
  res.json({ message: 'News deleted.' });
}

module.exports = { listNews, getNews, createNews, updateNews, deleteNews };
