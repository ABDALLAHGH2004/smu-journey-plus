// AbsenceAlert.jsx
// ONE warning for all the courses where the student is 1 absence (or less) from elimination.
// The courses come from needsAbsenceAlert() (courseService), the same rule as the Absences page.
// Props:
//   courses - the courses that need an alert (empty -> nothing is shown)

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { ExclamationTriangle } from 'react-bootstrap-icons';
import { plural } from './dashboardHelpers';

function AbsenceAlert({ courses }) {
  if (courses.length === 0) return null;

  // Title: "2 courses are 1 absence from elimination" (or "at the absence limit" if one is already reached)
  const limitReached = courses.some((c) => c.absences >= c.maxAbsences);
  const verb = courses.length === 1 ? 'is' : 'are';
  const title = limitReached
    ? `${plural(courses.length, 'course')} ${verb} at the absence limit`
    : `${plural(courses.length, 'course')} ${verb} 1 absence from elimination`;

  return (
    <div className="dash-alert">
      <ExclamationTriangle size={18} className="dash-alert__icon" aria-hidden="true" />
      <div className="dash-alert__text">
        <strong>{title}</strong>
        <div>
          {courses.map((c, index) => (
            <span key={c.id}>
              {index > 0 && ' · '}
              {c.code}
              {/* the course name is hidden on phones to keep the alert short */}
              <span className="d-none d-md-inline"> {c.name}</span> ({c.absences}/{c.maxAbsences})
            </span>
          ))}
        </div>
      </div>
      <Button as={Link} to="/absences" variant="dark" size="sm" className="dash-alert__btn">
        Justify an absence
      </Button>
    </div>
  );
}

export default AbsenceAlert;
