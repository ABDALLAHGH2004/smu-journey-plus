// dashboardHelpers.js
// Small pure functions used by the 3 dashboards (no data, no React).

import { getSemesterOf } from '../../modules/progress/utils/dates';

// "Good morning" before 12:00, "Good afternoon" before 18:00, then "Good evening".
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// "Friday, 27 November 2026 · Fall semester"
export function todayLine(date = new Date()) {
  // weekday and the rest are formatted separately: browsers don't agree on the comma
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${weekday}, ${day} · ${getSemesterOf(date).season} semester`;
}

// plural(1, 'exam') -> '1 exam', plural(2, 'meeting') -> '2 meetings'
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

// ['1 exam', '2 meetings', '1 room booking'] -> '1 exam, 2 meetings and 1 room booking'
export function joinWithAnd(parts) {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

// The "next 7 days" sentence from countNextDays() of agendaService.
// { exam: 1, meeting: 2, room: 1 } -> 'You have 1 exam, 2 meetings and 1 room booking in the next 7 days.'
export function weekSummary(counts) {
  const parts = [];
  if (counts.exam) parts.push(plural(counts.exam, 'exam'));
  if (counts.meeting) parts.push(plural(counts.meeting, 'meeting'));
  if (counts.room) parts.push(plural(counts.room, 'room booking'));
  if (parts.length === 0) return 'Nothing scheduled in the next 7 days.';
  return `You have ${joinWithAnd(parts)} in the next 7 days.`;
}

// Agenda item -> 'Tue 1 Dec, 14:15 · Dr. Leila Mansour'
export function whenAndWho(item) {
  const day = new Date(`${item.date}T00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${day}, ${item.start} · ${item.short}`;
}

// Average of a list of numbers, rounded to 1 decimal (null for an empty list).
export function average(numbers) {
  if (numbers.length === 0) return null;
  const sum = numbers.reduce((total, n) => total + n, 0);
  return Math.round((sum / numbers.length) * 10) / 10;
}
