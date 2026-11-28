// RequestDetailsModal.jsx
// Everything about one request + its status history as a vertical timeline.
// Props:
//   request     - the request to show
//   studentName - shown to the admin (optional)
//   onClose

import { Modal, Button } from 'react-bootstrap';
import StatusBadge from '../../../../components/StatusBadge';
import { getDocLabel, labelOf, LANGUAGES, formatDate, formatDateTime } from '../../constants';

function RequestDetailsModal({ request, studentName, onClose }) {
  const lastIndex = request.history.length - 1;

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 flex-wrap">
          {getDocLabel(request)}
          <StatusBadge status={request.status} />
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {/* definition list: label / value pairs */}
        <dl className="rq-details">
          {studentName && (
            <>
              <dt>Student</dt>
              <dd>{studentName}</dd>
            </>
          )}
          <dt>Language</dt>
          <dd>{labelOf(LANGUAGES, request.language)}</dd>
          <dt>Copies</dt>
          <dd>{request.copies}</dd>
          <dt>Sent on</dt>
          <dd>{formatDate(request.createdAt)}</dd>
          {request.comment && (
            <>
              <dt>Comment</dt>
              <dd>{request.comment}</dd>
            </>
          )}
        </dl>

        <h2 className="h6 mb-3">Status history</h2>
        {/* One step per status change, oldest first. The last one is the current status. */}
        <ol className="rq-timeline">
          {request.history.map((step, index) => (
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
      </Modal.Body>

      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default RequestDetailsModal;
