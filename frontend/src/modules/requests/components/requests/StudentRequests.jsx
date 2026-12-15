// StudentRequests.jsx
// Student view of /requests: "New request" button, list of my requests with their status
// (steps or rejection reason), cancel while pending. "Details" opens /requests/:id.
// Everything comes from MongoDB; the server notifies the admins of a new request.

import { useState, useEffect, useCallback } from 'react';
import { Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkText } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getMyRequests, createRequest, cancelRequest, canMoveTo } from '../../services/requestService';
import { getDocLabel } from '../../constants';
import RequestCard from './RequestCard';
import RequestFormModal from './RequestFormModal';

function StudentRequests() {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [toCancel, setToCancel] = useState(null); // request waiting for "Are you sure?"

  // Load my requests when the page opens.
  useEffect(() => {
    getMyRequests().then((list) => {
      setRequests(list);
      setLoading(false);
    });
  }, [user.id]);

  const reload = useCallback(async () => {
    setRequests(await getMyRequests());
  }, []);

  // Called by RequestFormModal. If the service throws, the form shows the error.
  const handleSave = async (data) => {
    await createRequest(data); // the server notifies every admin
    showToast('Request sent!', 'success');
    setShowForm(false);
    reload();
  };

  // "Yes, cancel" in the ConfirmModal
  const handleCancel = async () => {
    await cancelRequest(toCancel.id); // if it fails, the dialog shows the server's message
    showToast('Request cancelled.', 'success');
    reload();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        <Button variant="primary" onClick={() => setShowForm(true)}>
          <PlusLg className="me-1" /> New request
        </Button>
      </div>

      {requests.length === 0 && (
        <EmptyState
          icon={FileEarmarkText}
          title="No requests yet"
          message="Need a certificate or a transcript? Send a request."
        />
      )}

      {requests.map((request) => (
        <RequestCard key={request.id} request={request}>
          {/* Cancel only while pending: the server's status flow (REQUEST_TRANSITIONS) says so */}
          {canMoveTo(request, 'cancelled') && (
            <Button variant="outline-danger" size="sm" onClick={() => setToCancel(request)}>
              Cancel
            </Button>
          )}
        </RequestCard>
      ))}

      {/* Modals: rendered only when open, so their state starts fresh each time */}
      {showForm && <RequestFormModal onSave={handleSave} onClose={() => setShowForm(false)} />}

      <ConfirmModal
        show={toCancel !== null}
        title="Cancel request"
        message={toCancel && `Cancel your request "${getDocLabel(toCancel)}"?`}
        confirmText="Yes, cancel"
        cancelText="Keep it"
        variant="danger"
        onConfirm={handleCancel}
        onClose={() => setToCancel(null)}
      />
    </>
  );
}

export default StudentRequests;
