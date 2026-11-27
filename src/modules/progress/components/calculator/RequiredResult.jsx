// RequiredResult.jsx  (Module 4 – Academic Progress)
// The big answer of the calculator: the score needed on the final to pass.
// Props:
//   course - a course from getCalculatorData() (has toPass = getRequiredFinalScore(course, PASSING_GRADE))

import { PASSING_GRADE } from '../../../../services/courseService';
import { riskVariant } from '../../services/progressService';

function RequiredResult({ course }) {
  const result = course.toPass;
  const variant = riskVariant(result);

  return (
    <div className={`pg-result pg-result--${variant}`}>
      {/* One message per case: possible / reached / impossible */}
      {result.status === 'possible' && (
        <div className="pg-result__big">
          You need at least{' '}
          <span className={`pg-result__number pg-text--${variant}`}>{result.needed}/100</span> on the final to pass.
        </div>
      )}
      {result.status === 'reached' && (
        <div className="pg-result__big">
          <span className="pg-text--success">Already passed!</span> Even 0/100 on the final is enough.
        </div>
      )}
      {result.status === 'impossible' && (
        <div className="pg-result__big">
          <span className="pg-text--danger">Passing is not possible any more:</span> you would need{' '}
          {result.needed}/100 on the final.
        </div>
      )}

      {/* How we got the answer, in one line */}
      <p className="pg-small mb-0 mt-2">
        You already have {result.earned} points out of 100. The final is worth {result.finalWeight}%, and you need{' '}
        {PASSING_GRADE} to pass.
        {result.status === 'impossible' && ` Talk to ${course.professor} about a makeup exam.`}
      </p>

      {/* Other components without a score were counted as 0 */}
      {result.missing.length > 0 && (
        <p className="pg-small mb-0 mt-1">
          Not graded yet (counted as 0): {result.missing.join(', ')}.
        </p>
      )}
    </div>
  );
}

export default RequiredResult;
