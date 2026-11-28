// newsService.js  (News)
// Campus news shown on the dashboards and on the /news page.
// Everyone can read the news; only the admin adds or deletes them.
//
// Collection "news": { id, title, category, startDate, endDate, summary, createdAt }

import { readCollection, writeCollection, fakeDelay, generateId } from '../../../services/storage';
import { addNotification } from '../../../services/notificationService';
import { getUsersByRole } from '../../../services/userService';

// Newest first (by the date of the event).
export async function getNews() {
  await fakeDelay();
  return readCollection('news').sort((a, b) => b.startDate.localeCompare(a.startDate));
}

// The "count" most recent news (for the dashboard).
export async function getLatestNews(count = 3) {
  const news = await getNews();
  return news.slice(0, count);
}

// Admin: add a news item, then notify every student.
// data: { title, category, startDate, endDate, summary } (already checked by the form)
export async function addNews(data) {
  await fakeDelay();
  const news = { id: generateId('news'), ...data, createdAt: new Date().toISOString() };
  writeCollection('news', [...readCollection('news'), news]);

  // One notification per student (the students are real accounts from the API).
  // Promise.all waits for all of them.
  const students = await getUsersByRole('student');
  await Promise.all(students.map((s) => addNotification(s.id, 'Campus news', news.title)));
  return news;
}

// Admin: delete a news item.
export async function deleteNews(id) {
  await fakeDelay();
  writeCollection('news', readCollection('news').filter((n) => n.id !== id));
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
