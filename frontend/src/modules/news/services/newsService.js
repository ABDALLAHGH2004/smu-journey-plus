// newsService.js  (News)
// Campus news, through the API (backend/controllers/newsController.js).
// Everyone reads; only the admin adds (the SERVER notifies every student), edits or deletes.
//
// News shape: { id, title, category, date, endDate ('' = one day), summary, body, createdAt }
// The cards call the first day "startDate", so we add it.

import { api, toQuery, mapPage } from '../../../services/api';

function toNews(news) {
  return { ...news, startDate: news.date };
}

const NEWS_PER_PAGE = 9; // 3 rows of 3 cards

// Newest event first. -> { items, page, pages, total }
export async function getNews(page = 1) {
  return mapPage(await api.get(`/news${toQuery({ page, limit: NEWS_PER_PAGE })}`), toNews);
}

// One news item, for its own page (/news/:id).
export async function getNewsItem(id) {
  const { news } = await api.get(`/news/${id}`);
  return toNews(news);
}

// Admin: data: { title, category, startDate, endDate, summary, body }
// -> { news, notified (how many students were notified) }
export async function addNews(data) {
  const { news, notified } = await api.post('/news', { ...data, date: data.startDate });
  return { news: toNews(news), notified };
}

// Admin: correct a news item (same data). The students are not notified a second time.
export async function updateNews(id, data) {
  const { news } = await api.patch(`/news/${id}`, { ...data, date: data.startDate });
  return toNews(news);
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
