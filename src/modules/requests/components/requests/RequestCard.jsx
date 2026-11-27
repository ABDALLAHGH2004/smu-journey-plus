// RequestCard.jsx
// One document request in a list (cards instead of a table, so it fits on a phone).
// Props:
//   request     - the request to show
//   studentName - shown to the admin (optional)
//   onDetails   - open the details modal (with the timeline)
//   children    - extra buttons on the right (cancel for the student, actions for the admin)

import { Button } from 'react-bootstrap';
import StatusBadge from '../../../../components/StatusBadge';
import { getDocLabel, labelOf, LANGUAGES, formatDate } from '../../constants';

function RequestCard({ request, studentName, onDetails, children }) {
  return (
    <div className="rq-row card-surface">
      <div className="rq-row__main">
        <div className="rq-row__title">
          {getDocLabel(request)}
          <StatusBadge status={request.status} />
        </div>
        {studentName && <div className="small">{studentName}</div>}
        <div className="small text-muted-custom">
          {labelOf(LANGUAGES, request.language)} · {request.copies} cop{request.copies > 1 ? 'ies' : 'y'} · Sent{' '}
          {formatDate(request.createdAt)}
        </div>
        {request.adminNote && <div className="small text-muted-custom">Note: {request.adminNote}</div>}
      </div>

      <div className="rq-row__actions">
        <Button variant="outline-primary" size="sm" onClick={onDetails}>
          Details
        </Button>
        {children}
      </div>
    </div>
  );
}

export default RequestCard;
