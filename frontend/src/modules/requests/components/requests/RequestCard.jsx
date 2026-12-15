// RequestCard.jsx
// One document request in a list (cards instead of a table, so it fits on a phone).
// Shows the status clearly with RequestProgress (steps, or the rejection reason).
// Props:
//   request     - the request to show
//   studentName - shown to the admin (optional)
//   children    - extra buttons on the right (cancel for the student, actions for the admin)

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import StatusBadge from '../../../../components/StatusBadge';
import { getDocLabel, labelOf, LANGUAGES } from '../../constants';
import { formatDate } from '../../../../utils/dates';
import RequestProgress from './RequestProgress';

function RequestCard({ request, studentName, children }) {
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
        {/* "Details" opens the page of the request, with its timeline */}
        <Button as={Link} to={`/requests/${request.id}`} variant="outline-primary" size="sm">
          Details
        </Button>
        {children}
      </div>
    </div>
  );
}

export default RequestCard;
