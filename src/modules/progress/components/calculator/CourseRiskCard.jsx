// CourseRiskCard.jsx  (Module 4 – Academic Progress)
// One course in the calculator overview: the score needed on the final to pass.
// The whole card is a button: clicking it selects the course.
// Props:
//   course   - a course from getCalculatorData()
//   selected - true if it is the course shown in the details
//   onSelect - called with the course id

import { riskVariant } from '../../services/progressService';

function CourseRiskCard({ course, selected, onSelect }) {
  const result = course.toPass;
  const variant = riskVariant(result);

  return (
    <button
      type="button"
      className={`pg-risk-card card-surface pg-risk-card--${variant} ${selected ? 'pg-risk-card--selected' : ''}`}
      onClick={() => onSelect(course.id)}
      aria-pressed={selected}
    >
      <span className="pg-risk-card__title">
        {course.code} – {course.name}
      </span>
      <span className="pg-small">{course.professor}</span>
      <span className={`pg-text--${variant} fw-semibold`}>
        {result.status === 'possible' && `Needs ${result.needed}/100 on the final`}
        {result.status === 'reached' && 'Already passed'}
        {result.status === 'impossible' && `Not possible (needs ${result.needed})`}
      </span>
    </button>
  );
}

export default CourseRiskCard;
