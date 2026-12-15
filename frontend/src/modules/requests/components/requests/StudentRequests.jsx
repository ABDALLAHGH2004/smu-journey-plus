// StudentRequests.jsx
// Student view of /requests: "New request" button, list of my requests with their status
// (steps or rejection reason), cancel while pending. "Details" opens /requests/:id.
// Everything comes from MongoDB; the server notifies the admins of a new request.

import { useState, useCallback } from 'react';
import { Button } from 'react-bootstrap';
import { PlusLg, FileEarmarkText } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import { useUrlFilters } from '../../../../hooks/useUrlFilters';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ErrorState from '../../../../components/ErrorState';
import PageNav from '../../../../components/PageNav';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getMyRequests, createRequest, cancelRequest, canMoveTo } from '../../services/requestService';
import { getDocLabel } from '../../constants';
import RequestCard from './RequestCard';
import RequestFormModal from './RequestFormModal';

const DEFAULT_FILTERS = { page: '1' }; // the page number is in the address: /requests?page=2

function StudentRequests() {
  const { showToast } = useNotifications();

  const { filters, setFilter } = useUrlFilters(DEFAULT_FILTERS);
  const load = useCallback(() => getMyRequests(filters.page), [filters.page]);
  const { data: result, error, reload } = useLoad(load);

  const [showForm, setShowForm] = useState(false);
  const [toCancel, setToCancel] = useState(null); // request waiting for "Are you sure?"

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

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!result) return <LoadingSpinner />;

  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        <Button variant="primary" onClick={() => setShowForm(true)}>
          <PlusLg className="me-1" /> New request
        </Button>
      </div>

      {result.total === 0 && (
        <EmptyState
          icon={FileEarmarkText}
          title="No requests yet"
          message="Need a certificate or a transcript? Send a request."
        />
      )}

      {result.items.map((request) => (
        <RequestCard key={request.id} request={request}>
          {/* Cancel only while pending: the server's status flow (REQUEST_TRANSITIONS) says so */}
          {canMoveTo(request, 'cancelled') && (
            <Button variant="outline-danger" size="sm" onClick={() => setToCancel(request)}>
              Cancel
            </Button>
          )}
        </RequestCard>
      ))}
      <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="requests" />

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
