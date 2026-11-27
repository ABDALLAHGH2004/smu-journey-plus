// AtRiskCourseCard.jsx  (Module 4 – Academic Progress)
// Small dashboard card: the course where the student needs the highest score on the final.
// Links to the calculator.
// Props:
//   studentId - id of the logged-in student

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calculator } from 'react-bootstrap-icons';
import { getMostAtRiskCourse, riskVariant } from '../../services/progressService';
import '../../progress.css';

function AtRiskCourseCard({ studentId }) {
  const [course, setCourse] = useState(undefined); // undefined = loading, null = no course

  useEffect(() => {
    getMostAtRiskCourse(studentId).then(setCourse);
  }, [studentId]);

  // Same color as in the calculator (danger / warning / accent / success).
  const variant = course ? riskVariant(course.toPass) : 'accent';

  return (
    <Link to="/calculator" className="stat-card card-surface pg-dash-card">
      <div className={`stat-card__icon stat-card__icon--${variant}`}>
        <Calculator size={22} />
      </div>
      <div>
        {course === undefined && <div className="stat-card__value">…</div>}
        {course === null && <div className="pg-dash-card__value">No courses</div>}
        {course && (
          <>
            <div className="pg-dash-card__value">{course.code}</div>
            <div className={`pg-text--${variant} small fw-semibold`}>
              {course.toPass.status === 'possible' && `Needs ${course.toPass.needed}/100 on the final`}
              {course.toPass.status === 'impossible' && `Can't pass any more (needs ${course.toPass.needed})`}
              {course.toPass.status === 'reached' && 'All courses already passed'}
            </div>
          </>
        )}
        <div className="stat-card__label">Most at-risk course</div>
      </div>
    </Link>
  );
}

export default AtRiskCourseCard;
