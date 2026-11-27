// RequiredResult.jsx  (Module 4 – Academic Progress)
// The big answer of the calculator, for the TWO goals of the MedTech rule:
//   "To pass (45): at least 69.6/100 · For full credit (50): at least 80.7/100"
// Each goal has its own state: possible / already reached / impossible.
// Props:
//   course - a course from getCalculatorData() (has goals = getFinalGoals(course))

import { PASS_GRADE, FULL_CREDIT_GRADE } from '../../../../services/courseService';
import { riskVariant } from '../../services/progressService';

// Color of ONE goal: red if impossible, green if reached, orange if 70 or more is needed.
function goalVariant(result) {
  if (result.status === 'impossible') return 'danger';
  if (result.status === 'reached') return 'success';
  return result.needed >= 70 ? 'warning' : 'accent';
}

// One goal: its title ("To pass (45)") and the answer for its state.
function Goal({ title, result }) {
  const variant = goalVariant(result);
  return (
    <div className="pg-goal">
      <div className="pg-goal__title">{title}</div>
      {result.status === 'possible' && (
        <div className="pg-result__big">
          at least <span className={`pg-result__number pg-text--${variant}`}>{result.needed}/100</span>
        </div>
      )}
      {result.status === 'reached' && (
        <div className="pg-result__big">
          <span className="pg-text--success">Already reached</span>
          <div className="pg-small fw-normal">Even 0/100 on the final is enough.</div>
        </div>
      )}
      {result.status === 'impossible' && (
        <div className="pg-result__big">
          <span className="pg-text--danger">Not possible any more</span>
          <div className="pg-small fw-normal">You would need {result.needed}/100 on the final.</div>
        </div>
      )}
    </div>
  );
}

function RequiredResult({ course }) {
  const { pass, full } = course.goals;

  return (
    <div className={`pg-result pg-result--${riskVariant(course.goals)}`}>
      <div className="pg-goals">
        <Goal title={`To pass (${PASS_GRADE})`} result={pass} />
        <Goal title={`For full credit (${FULL_CREDIT_GRADE})`} result={full} />
      </div>

      {/* How we got the answer, in one line (earned and final weight are the same for both goals) */}
      <p className="pg-small mb-0 mt-3">
        You already have {pass.earned} points out of 100. The final is worth {pass.finalWeight}%. MedTech rule: {PASS_GRADE}{' '}
        to pass, {FULL_CREDIT_GRADE} for full credit.
        {pass.status === 'impossible' && ` Talk to ${course.professor} about a makeup exam.`}
      </p>

      {/* Other components without a score were counted as 0 */}
      {pass.missing.length > 0 && (
        <p className="pg-small mb-0 mt-1">Not graded yet (counted as 0): {pass.missing.join(', ')}.</p>
      )}
    </div>
  );
}

export default RequiredResult;
