// AttendanceCard.jsx
// Absences per course as small squares: one square per allowed absence, filled = used.
//   CS331   ■ ■ ■ □   3/4   (red: 1 more absence = eliminated)
// The color comes from getAbsenceLevel() (courseService), like the Absences page.
// Props:
//   courses - the student's courses
//   limit   - how many courses to show (the most at risk first)

import { Link } from 'react-router-dom';
import { getAbsenceLevel } from '../../services/courseService';

// absence level -> color name used in dashboard.css
const LEVEL_COLORS = { ok: 'ok', caution: 'caution', last: 'danger', eliminated: 'danger' };

function AttendanceCard({ courses, limit = 4 }) {
  // Most used share of the allowed absences first: 3/4 before 2/3 before 2/4...
  const sorted = [...courses]
    .sort((a, b) => b.absences / b.maxAbsences - a.absences / a.maxAbsences)
    .slice(0, limit);

  return (
    <section className="card-surface">
      <h3 className="dash-card-title">Attendance</h3>
      <ul className="dash-attendance">
        {sorted.map((course) => {
          const color = LEVEL_COLORS[getAbsenceLevel(course)];
          // [0, 1, 2, 3] for maxAbsences = 4: one square each
          const squares = Array.from({ length: course.maxAbsences }, (_, i) => i);
          return (
            <li key={course.id} className={`dash-attendance__row dash-attendance__row--${color}`}>
              <span className="dash-attendance__code">{course.code}</span>
              <span className="dash-attendance__squares" aria-hidden="true">
                {squares.map((i) => (
                  <span key={i} className={`dash-attendance__square ${i < course.absences ? 'is-used' : ''}`} />
                ))}
              </span>
              <span className="dash-attendance__count">
                {course.absences}/{course.maxAbsences}
                <span className="visually-hidden"> absences</span>
              </span>
            </li>
          );
        })}
      </ul>
      <Link to="/absences" className="card-link">
        All courses →
      </Link>
    </section>
  );
}

export default AttendanceCard;
