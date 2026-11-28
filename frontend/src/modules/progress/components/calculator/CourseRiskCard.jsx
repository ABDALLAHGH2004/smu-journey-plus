// CourseRiskCard.jsx  (Module 4 – Academic Progress)
// One course in the calculator overview: the score needed on the final to pass (45)
// and to get full credit (50). Same getFinalGoals() result as the big answer above.
// The whole card is a button: clicking it selects the course.
// Props:
//   course   - a course from getCalculatorData() (has goals = { pass, full })
//   selected - true if it is the course shown in the details
//   onSelect - called with the course id

import { PASS_GRADE, FULL_CREDIT_GRADE } from '../../../../services/courseService';
import { riskVariant } from '../../services/progressService';

// Short answer for one goal: "69.6/100", "reached" or "not possible".
function shortAnswer(result) {
  if (result.status === 'reached') return 'reached';
  if (result.status === 'impossible') return 'not possible';
  return `${result.needed}/100`;
}

// The main line of the card, depending on how far the course is.
function headline({ pass, full }) {
  if (pass.status === 'impossible') return `Can't pass any more (needs ${pass.needed})`;
  if (full.status === 'reached') return 'Full credit already reached';
  if (pass.status === 'reached') return `Passed · needs ${full.needed}/100 for full credit`;
  return `Needs ${pass.needed}/100 on the final to pass`;
}

function CourseRiskCard({ course, selected, onSelect }) {
  const { pass, full } = course.goals;
  // No grade yet: a neutral card (the calculator needs at least one grade).
  const variant = course.graded ? riskVariant(course.goals) : 'muted';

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
      {course.graded ? (
        <>
          <span className={`pg-text--${variant} fw-semibold`}>{headline(course.goals)}</span>
          <span className="pg-small">
            Pass ({PASS_GRADE}): {shortAnswer(pass)} · Full credit ({FULL_CREDIT_GRADE}): {shortAnswer(full)}
          </span>
        </>
      ) : (
        <span className="pg-small fw-semibold">No grade yet</span>
      )}
    </button>
  );
}

export default CourseRiskCard;
