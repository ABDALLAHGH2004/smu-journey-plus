// newsSeed.js  (News)
// Real campus news, written to localStorage by src/services/seed.js on the first run.
// startDate / endDate: 'YYYY-MM-DD'. endDate is '' when the news is about a single day.

export const newsSeed = [
  {
    id: 'news1',
    title: 'ICFSET 2026',
    category: 'conference',
    startDate: '2026-11-23',
    endDate: '2026-11-25',
    summary: 'Where Science Shapes Sustainable Technologies — an international conference hosted by MedTech-SMU.',
    createdAt: '2026-10-01T09:00:00.000Z',
  },
  {
    id: 'news2',
    title: 'EOF 18th Edition: Wrap-Up',
    category: 'student_life',
    startDate: '2026-08-27',
    endDate: '',
    summary: 'From August 27 to August 30 at South Mediterranean University — the highlights.',
    createdAt: '2026-09-02T09:00:00.000Z',
  },
  {
    id: 'news3',
    title: 'SMU Research Days 2026',
    category: 'research',
    startDate: '2026-06-18',
    endDate: '',
    summary: '6th edition: AI, sovereignty and sustainable transformation — the Tunisian and Mediterranean challenge.',
    createdAt: '2026-06-01T09:00:00.000Z',
  },
];
