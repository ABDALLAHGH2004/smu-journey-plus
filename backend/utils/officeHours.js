// utils/officeHours.js
// The office-hours calculation, shared by the slots list and the booking check,
// so "what the student sees" and "what the server accepts" can never disagree.

const Availability = require('../models/Availability');
const DayOff = require('../models/DayOff');
const { splitIntoSlots, weekdayOf } = require('./time');

// Everything needed to compute a professor's slots: weekly rows + days off.
async function loadHours(professorId) {
  const [rows, daysOff] = await Promise.all([
    Availability.find({ professor: professorId }),
    DayOff.find({ professor: professorId }),
  ]);
  return { rows, daysOff };
}

// All slot start times of a professor on one date, BEFORE removing bookings:
//   1. nothing on a day off
//   2. the weekly rows for that day of the week, each split into slots (15 min by default)
//   3. sorted, without duplicates (in case two rows overlap)
// -> [{ start: '10:00', minutes: 15 }, ...]
function slotsOnDate(hours, date) {
  if (hours.daysOff.some((d) => d.date === date)) return [];

  const slots = [];
  hours.rows
    .filter((row) => row.dayOfWeek === weekdayOf(date))
    .forEach((row) => {
      splitIntoSlots(row.start, row.end, row.slotMinutes).forEach((start) => {
        if (!slots.some((s) => s.start === start)) slots.push({ start, minutes: row.slotMinutes, office: row.office });
      });
    });
  return slots.sort((a, b) => a.start.localeCompare(b.start));
}

module.exports = { loadHours, slotsOnDate };
