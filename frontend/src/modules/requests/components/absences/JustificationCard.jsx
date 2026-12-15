// JustificationCard.jsx
// One absence justification in a list.
// Props:
//   justification - the justification (with .course added by the service)
//   studentName   - shown to the admin (optional)
//   children      - buttons on the right (View proof / Review)

import StatusBadge from '../../../../components/StatusBadge';
import { ABSENCE_REASONS, labelOf } from '../../constants';
import { formatDate } from '../../../../utils/dates';

function JustificationCard({ justification, studentName, children }) {
  const j = justification; // shorter name
  return (
    <div className="rq-row card-surface">
      <div className="rq-row__main">
        <div className="rq-row__title">
          {j.course.code} · Absence of {formatDate(j.absenceDate)}
          <StatusBadge status={j.status} />
        </div>
        {studentName && <div className="small">{studentName}</div>}
        <div className="small text-muted-custom">
          {labelOf(ABSENCE_REASONS, j.reason)} · Sent {formatDate(j.createdAt)}
        </div>
        {j.details && <div className="small text-muted-custom">“{j.details}”</div>}
        {j.decisionNote && (
          <div className={`small ${j.status === 'rejected' ? 'text-danger-custom' : 'text-muted-custom'}`}>
            {j.status === 'rejected' ? 'Reason' : 'Note'}: {j.decisionNote}
          </div>
        )}
      </div>
      <div className="rq-row__actions">{children}</div>
    </div>
  );
}

export default JustificationCard;
