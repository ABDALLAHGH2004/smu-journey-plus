// newsService.js  (News)
// Campus news, through the API (backend/controllers/newsController.js).
// Everyone reads; only the admin adds (the SERVER notifies every student) or deletes.
//
// News shape: { id, title, category, date, endDate ('' = one day), summary, body, createdAt }
// The cards call the first day "startDate", so we add it.

import { api } from '../../../services/api';

function toNews(news) {
  return { ...news, startDate: news.date };
}

// Newest event first.
export async function getNews() {
  const { news } = await api.get('/news');
  return news.map(toNews);
}

// One news item, for its own page (/news/:id).
export async function getNewsItem(id) {
  const { news } = await api.get(`/news/${id}`);
  return toNews(news);
}

// The "count" most recent news (for the dashboard).
export async function getLatestNews(count = 3) {
  const { news } = await api.get(`/news?limit=${count}`);
  return news.map(toNews);
}

// Admin: data: { title, category, startDate, endDate, summary, body }
// -> { news, notified (how many students were notified) }
export async function addNews(data) {
  const { news, notified } = await api.post('/news', { ...data, date: data.startDate });
  return { news: toNews(news), notified };
}

// Admin: delete a news item.
export async function deleteNews(id) {
  await api.del(`/news/${id}`);
}

// Pure helper: the date line of a news item.
//   one day             -> '27 Aug 2026'
//   same month          -> '23–25 Nov 2026'
//   different months    -> '28 Nov – 2 Dec 2026'
export function formatNewsDate(news) {
  const start = new Date(`${news.startDate}T00:00`);
  const full = (date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  if (!news.endDate || news.endDate === news.startDate) return full(start);

  const end = new Date(`${news.endDate}T00:00`);
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()}–${full(end)}`;
  }
  return `${start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${full(end)}`;
}
