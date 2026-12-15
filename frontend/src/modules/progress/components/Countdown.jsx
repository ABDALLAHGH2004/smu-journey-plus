// Countdown.jsx  (Module 4 – Academic Progress)
// Live countdown to a date: days, hours, minutes, seconds. Updates every second.
// Props:
//   target  - a Date (when the exam starts)
//   compact - true: one short line ("3d 04h 12m 09s") for small cards

import { useState, useEffect } from 'react';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// 9 -> '09'
const twoDigits = (n) => String(n).padStart(2, '0');
import '../progress.css'; // also used by the dashboards, which don't load the other progress pages

function Countdown({ target, compact = false }) {
  // The current time. Changing it every second re-renders the component.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    // Start a timer when the component appears...
    const timer = setInterval(() => setNow(Date.now()), SECOND);
    // ...and stop it when the component disappears (cleanup), otherwise it would keep
    // running in the background after we leave the page.
    return () => clearInterval(timer);
  }, []);

  // Milliseconds left. Split them into days, hours, minutes, seconds.
  const left = target - now;
  if (left <= 0) return <span className="pg-countdown--compact">Started</span>;

  const days = Math.floor(left / DAY);
  const hours = Math.floor((left % DAY) / HOUR);
  const minutes = Math.floor((left % HOUR) / MINUTE);
  const seconds = Math.floor((left % MINUTE) / SECOND);

  if (compact) {
    return (
      <span className="pg-countdown--compact">
        {days}d {twoDigits(hours)}h {twoDigits(minutes)}m {twoDigits(seconds)}s
      </span>
    );
  }

  const parts = [
    { value: days, unit: days === 1 ? 'day' : 'days' },
    { value: twoDigits(hours), unit: 'hours' },
    { value: twoDigits(minutes), unit: 'min' },
    { value: twoDigits(seconds), unit: 'sec' }, // the seconds are lime (see progress.css)
  ];

  return (
    <div className="pg-countdown" aria-label="Time left before the exam">
      {parts.map((part) => (
        <div key={part.unit} className="pg-countdown__box">
          <div className="pg-countdown__value">{part.value}</div>
          <div className="pg-countdown__unit">{part.unit}</div>
        </div>
      ))}
    </div>
  );
}

export default Countdown;
