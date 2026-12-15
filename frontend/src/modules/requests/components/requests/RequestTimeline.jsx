// RequestTimeline.jsx
// The history of a request as a vertical timeline: one step per status change, oldest first.
// Props:
//   history - [{ status, date, note, byName }]

import StatusBadge from '../../../../components/StatusBadge';
import { formatDateTime } from '../../../../utils/dates';

function RequestTimeline({ history }) {
  const lastIndex = history.length - 1; // the last step is the current status

  return (
    <ol className="rq-timeline">
      {history.map((step, index) => (
        <li
          key={`${step.status}-${step.date}`}
          className={`rq-timeline__step ${index === lastIndex ? 'rq-timeline__step--current' : ''}`}
        >
          <StatusBadge status={step.status} />
          <div className="rq-timeline__date">{formatDateTime(step.date)}</div>
          {step.byName && <div className="rq-timeline__by">by {step.byName}</div>}
          {step.note && <div className="rq-timeline__note">{step.note}</div>}
        </li>
      ))}
    </ol>
  );
}

export default RequestTimeline;
