// ExamCalendar.jsx  (Module 4 – Academic Progress)
// A month calendar made with a CSS grid (7 columns). Days with an exam are colored.
// Previous / next buttons change the month. Clicking a day selects it.
// Props:
//   exams        - the exams to mark (each has a date 'YYYY-MM-DD')
//   initialDate  - a 'YYYY-MM-DD' date: the calendar opens on its month
//   selectedDate - the selected day ('YYYY-MM-DD' or '')
//   onSelectDate - called with the clicked day ('YYYY-MM-DD')

import { useState, useMemo } from 'react';
import { Button } from 'react-bootstrap';
import { ChevronLeft, ChevronRight } from 'react-bootstrap-icons';
import { WEEK_DAYS, toDateString, toDateTime, todayString, formatMonth } from '../../../../utils/dates';

function ExamCalendar({ exams, initialDate, selectedDate, onSelectDate }) {
  // The month shown = a Date on the 1st of that month.
  // useState(function): computed only on the first render.
  const [month, setMonth] = useState(() => {
    const start = toDateTime(initialDate, '00:00');
    return new Date(start.getFullYear(), start.getMonth(), 1);
  });

  // Move one month back (-1) or forward (+1). new Date(2026, 12, 1) is January 2027: Date handles it.
  const changeMonth = (step) => {
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  };

  // Number of exams on each day: { '2026-12-09': 1, ... } (recomputed only when exams change).
  const examsPerDay = useMemo(() => {
    const counts = {};
    exams.forEach((exam) => {
      counts[exam.date] = (counts[exam.date] || 0) + 1;
    });
    return counts;
  }, [exams]);

  // The cells of the grid: empty cells before the 1st, then one cell per day.
  const cells = useMemo(() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    // getDay(): 0 = Sunday ... 6 = Saturday. Our weeks start on Monday, so Monday -> 0 ... Sunday -> 6.
    const emptyBefore = (month.getDay() + 6) % 7;
    // Day 0 of the NEXT month = last day of this month -> its date is the number of days.
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    const list = [];
    for (let i = 0; i < emptyBefore; i++) list.push(null);
    for (let day = 1; day <= daysInMonth; day++) list.push(toDateString(new Date(year, monthIndex, day)));
    return list;
  }, [month]);

  const today = todayString();

  return (
    <div className="pg-cal">
      <div className="pg-cal__head">
        <Button variant="outline-primary" size="sm" onClick={() => changeMonth(-1)} aria-label="Previous month">
          <ChevronLeft />
        </Button>
        <span className="pg-cal__month">{formatMonth(month)}</span>
        <Button variant="outline-primary" size="sm" onClick={() => changeMonth(1)} aria-label="Next month">
          <ChevronRight />
        </Button>
      </div>

      <div className="pg-cal__grid">
        {WEEK_DAYS.map((name) => (
          <div key={name} className="pg-cal__weekday">
            {name}
          </div>
        ))}

        {cells.map((date, index) => {
          // Empty cell before the 1st of the month (the index is a fine key: these never move).
          if (!date) return <div key={`empty-${index}`} />;

          const count = examsPerDay[date] || 0;
          // Build the list of CSS classes for this day.
          const classes = ['pg-cal__day'];
          if (date < today) classes.push('pg-cal__day--past'); // 'YYYY-MM-DD' strings compare like dates
          if (date === today) classes.push('pg-cal__day--today');
          if (count > 0) classes.push('pg-cal__day--exam');
          if (date === selectedDate) classes.push('pg-cal__day--selected');

          return (
            <button
              key={date}
              type="button"
              className={classes.join(' ')}
              onClick={() => onSelectDate(date)}
              aria-label={`${date}${count > 0 ? `, ${count} exam(s)` : ''}`}
              aria-pressed={date === selectedDate}
            >
              {Number(date.slice(8))}
              {count > 0 && <span className="pg-cal__dot" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ExamCalendar;
