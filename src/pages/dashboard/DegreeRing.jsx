// DegreeRing.jsx
// Degree progress ring drawn with simple inline SVG circles:
//   blue = credits completed, lime = in progress this semester, grey = remaining.
// How it works: a circle's border (stroke) is cut into a dash of the right length with
// strokeDasharray. The second arc starts where the first ends thanks to strokeDashoffset.
// Props:
//   progress - result of getDegreeProgress() (progressService)

import { Link } from 'react-router-dom';

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // length of the whole ring

function DegreeRing({ progress }) {
  const { creditsCompleted, creditsInProgress, creditsRemaining, creditsRequired, percentDone } = progress;
  const doneLength = (creditsCompleted / creditsRequired) * CIRCUMFERENCE;
  const nowLength = (creditsInProgress / creditsRequired) * CIRCUMFERENCE;

  return (
    <section className="card-surface dash-ring">
      <svg
        className="dash-ring__svg"
        viewBox="0 0 120 120"
        role="img"
        aria-label={`${percentDone}% of the degree: ${creditsCompleted} credits completed, ${creditsInProgress} in progress, ${creditsRemaining} remaining`}
      >
        {/* rotate(-90): start at the top instead of the right */}
        <g transform="rotate(-90 60 60)" fill="none" strokeWidth="14">
          <circle cx="60" cy="60" r={RADIUS} className="dash-ring__rest" />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            className="dash-ring__done"
            strokeDasharray={`${doneLength} ${CIRCUMFERENCE}`}
          />
          <circle
            cx="60"
            cy="60"
            r={RADIUS}
            className="dash-ring__now"
            strokeDasharray={`${nowLength} ${CIRCUMFERENCE}`}
            strokeDashoffset={-doneLength}
          />
        </g>
        <text x="60" y="60" textAnchor="middle" className="dash-ring__percent">
          {percentDone}%
        </text>
        <text x="60" y="77" textAnchor="middle" className="dash-ring__caption">
          of degree
        </text>
      </svg>

      <div>
        <h3 className="dash-card-title">Degree progress</h3>
        <ul className="dash-legend">
          <li>
            <span className="dash-legend__dot dash-legend__dot--done" /> {creditsCompleted} completed
          </li>
          <li>
            <span className="dash-legend__dot dash-legend__dot--now" /> {creditsInProgress} in progress
          </li>
          <li>
            <span className="dash-legend__dot dash-legend__dot--rest" /> {creditsRemaining} remaining
          </li>
        </ul>
        <div className="dash-small">
          Estimated graduation: <Link to="/progress">{progress.estimate.graduation}</Link>
        </div>
      </div>
    </section>
  );
}

export default DegreeRing;
