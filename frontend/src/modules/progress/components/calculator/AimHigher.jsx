// AimHigher.jsx  (Module 4 – Academic Progress)
// "Aim higher": for each letter grade, the score needed on the final,
// or "Already reached" / "Not possible".
// Props:
//   course - the selected course

import { useMemo } from 'react';
import { GRADE_SCALE } from '../../../../services/courseService';
import { getAimHigherTable } from '../../services/progressService';

function AimHigher({ course }) {
  // Recomputed only when the course changes.
  const lines = useMemo(() => getAimHigherTable(course, GRADE_SCALE), [course]);

  return (
    <ul className="pg-aim">
      {lines.map((line) => (
        <li key={line.letter}>
          <span>
            <span className="pg-aim__letter">{line.letter}</span>
            <span className="pg-small">≥ {line.min}</span>
          </span>
          {line.result.status === 'possible' && (
            <span>
              <strong>{line.result.needed}</strong>/100 on the final
            </span>
          )}
          {line.result.status === 'reached' && <span className="pg-text--success">Already reached</span>}
          {line.result.status === 'impossible' && <span className="pg-text--danger">Not possible</span>}
        </li>
      ))}
    </ul>
  );
}

export default AimHigher;
