// RequestCard.jsx
// One document request in a list (cards instead of a table, so it fits on a phone).
// Shows the status clearly with RequestProgress (steps, or the rejection reason).
// Props:
//   request     - the request to show
//   studentName - shown to the admin (optional)
//   onDetails   - open the details modal (with the timeline)
//   children    - extra buttons on the right (cancel for the student, actions for the admin)

import { Button } from 'react-bootstrap';
import StatusBadge from '../../../../components/StatusBadge';
import { getDocLabel, labelOf, LANGUAGES, formatDate } from '../../constants';
import RequestProgress from './RequestProgress';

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
        {request.adminNote && request.status !== 'rejected' && (
          <div className="small text-muted-custom">Note from the administration: {request.adminNote}</div>
        )}
        <RequestProgress request={request} />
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
