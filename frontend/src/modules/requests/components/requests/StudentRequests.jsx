// StudentRequests.jsx
// Student view of /requests: "New request" button, list of my requests, details, cancel.

import { useState, useEffect, useCallback } from 'react';
import { Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkText } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getUsersByRole } from '../../../../services/userService';
import { getMyRequests, createRequest, cancelRequest, canMoveTo } from '../../services/requestService';
import { getDocLabel } from '../../constants';
import RequestCard from './RequestCard';
import RequestFormModal from './RequestFormModal';
import RequestDetailsModal from './RequestDetailsModal';

function StudentRequests() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null); // request open in the details modal
  const [toCancel, setToCancel] = useState(null); // request waiting for "Are you sure?"

  // Load my requests when the page opens.
  useEffect(() => {
    getMyRequests(user.id).then((list) => {
      setRequests(list);
      setLoading(false);
    });
  }, [user.id]);

  const reload = useCallback(async () => {
    setRequests(await getMyRequests(user.id));
  }, [user.id]);

  // Called by RequestFormModal. If the service throws, the form shows the error.
  const handleSave = async (data) => {
    const request = await createRequest(data, user.id);
    // Tell every admin that a new request is waiting.
    const admins = await getUsersByRole('admin');
    admins.forEach((admin) =>
      notify(admin.id, 'New document request', `${user.firstName} ${user.lastName} requested: ${getDocLabel(request)}.`)
    );
    showToast('Request sent!', 'success');
    setShowForm(false);
    reload();
  };

  // "Yes, cancel" in the ConfirmModal
  const handleCancel = async () => {
    try {
      await cancelRequest(toCancel.id, user.id);
      showToast('Request cancelled.', 'success');
      reload();
    } catch (error) {
      showToast(error.message, 'danger');
    }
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
        <RequestCard key={request.id} request={request} onDetails={() => setSelected(request)}>
          {/* Cancel only while pending: the service's status flow says so */}
          {canMoveTo(request, 'cancelled') && (
            <Button variant="outline-danger" size="sm" onClick={() => setToCancel(request)}>
              Cancel
            </Button>
          )}
        </RequestCard>
      ))}

      {/* Modals: rendered only when open, so their state starts fresh each time */}
      {showForm && <RequestFormModal onSave={handleSave} onClose={() => setShowForm(false)} />}
      {selected && <RequestDetailsModal request={selected} onClose={() => setSelected(null)} />}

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
