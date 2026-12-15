// RequestPage.jsx  (Module 3 – Requests & Absences, /requests/:id)
// One document request: its details, where it is now, and its history as a timeline.
//   student (only their own): cancel while it is pending
//   admin: move it to the next status
// The bell links here, so a notification opens the exact request.

import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import BackLink from '../../../components/BackLink';
import StatusBadge from '../../../components/StatusBadge';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import ConfirmModal from '../../../components/ConfirmModal';
import {
  getRequest,
  cancelRequest,
  changeRequestStatus,
  canMoveTo,
  getAdminActions,
  ACTION_LABELS,
} from '../services/requestService';
import { getDocLabel, labelOf, LANGUAGES, formatDate } from '../constants';
import RequestProgress from '../components/requests/RequestProgress';
import RequestTimeline from '../components/requests/RequestTimeline';
import RequestActionModal from '../components/requests/RequestActionModal';
import '../requests.css';

function RequestPage() {
  const { id } = useParams(); // the ":id" of the address /requests/:id
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const isAdmin = user.role === 'admin';

  const [dialog, setDialog] = useState(''); // 'cancel' or '' (none)
  const [nextStatus, setNextStatus] = useState(null); // the status the admin clicked

  const load = useCallback(() => getRequest(id), [id]);
  const { data: request, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!request) return <LoadingSpinner />;

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleCancel = async () => {
    await cancelRequest(request.id);
    showToast('Request cancelled.', 'success');
    reload();
  };

  const handleStatus = async (note) => {
    await changeRequestStatus(request.id, nextStatus, note);
    showToast('Status changed. The student was notified.', 'success');
    setNextStatus(null);
    reload();
  };

  return (
    <>
      <BackLink to="/requests">All requests</BackLink>
      <PageHeader
        title={getDocLabel(request)}
        subtitle={isAdmin ? `Asked by ${request.studentName}` : `Sent on ${formatDate(request.createdAt)}`}
        actions={
          <>
            {/* One button per next status allowed by the flow (sent by the server in /api/config) */}
            {isAdmin &&
              getAdminActions(request).map((status) => (
                <Button
                  key={status}
                  variant={status === 'rejected' ? 'outline-danger' : 'primary'}
                  onClick={() => setNextStatus(status)}
                >
                  {ACTION_LABELS[status]}
                </Button>
              ))}
            {!isAdmin && canMoveTo(request, 'cancelled') && (
              <Button variant="outline-danger" onClick={() => setDialog('cancel')}>
                Cancel request
              </Button>
            )}
          </>
        }
      />

      <Row className="g-3">
        <Col lg={7}>
          <section className="card-surface h-100">
            <div className="details-pills">
              <StatusBadge status={request.status} boxed />
            </div>
            <dl className="details-list">
              {isAdmin && request.student && (
                <>
                  <dt>Student</dt>
                  <dd>
                    {request.studentName}
                    <br />
                    <span className="small text-muted-custom">
                      {request.student.program} · Year {request.student.year} · {request.student.email}
                    </span>
                  </dd>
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
              {request.adminNote && request.status !== 'rejected' && (
                <>
                  <dt>Administration</dt>
                  <dd>{request.adminNote}</dd>
                </>
              )}
            </dl>
            <RequestProgress request={request} />
          </section>
        </Col>
        <Col lg={5}>
          <section className="card-surface h-100">
            <h2 className="details-title">Status history</h2>
            <RequestTimeline history={request.history} />
          </section>
        </Col>
      </Row>

      <ConfirmModal
        show={dialog === 'cancel'}
        title="Cancel request"
        message={`Cancel your request "${getDocLabel(request)}"?`}
        confirmText="Yes, cancel"
        cancelText="Keep it"
        variant="danger"
        onConfirm={handleCancel}
        onClose={() => setDialog('')}
      />
      {nextStatus && (
        <RequestActionModal
          request={request}
          newStatus={nextStatus}
          studentName={request.studentName}
          onConfirm={handleStatus}
          onClose={() => setNextStatus(null)}
        />
      )}
    </>
  );
}

export default RequestPage;
