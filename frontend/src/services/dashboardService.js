// dashboardService.js
// GET /api/dashboard: the numbers of the home page, computed by the server from MongoDB.
// The answer depends on the role (backend/controllers/dashboardController.js):
//   student:   { courses, requests (still open), exams (upcoming, with my seat), news }
//   professor: { classAverages, toFollow, studentCount, exams (upcoming), news }
//   admin:     { students, professors, totalUsers, requestsByStatus, openRequests, proofsToReview,
//                proofsTotal, foundWaiting, lostCount, news }

import { api } from './api';

export async function getDashboard() {
  const data = await api.get('/dashboard');
  // News cards call the first day "startDate" (see newsService).
  return { ...data, news: data.news.map((n) => ({ ...n, startDate: n.date })) };
}
