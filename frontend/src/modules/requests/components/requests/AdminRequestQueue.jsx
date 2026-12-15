// AdminRequestQueue.jsx
// Admin view of /requests: all requests, filters (status, type), search by student name
// (filtered by the SERVER), and a button for each next status allowed by the flow
// (REQUEST_TRANSITIONS, sent by the server in /api/config).

import { useState, useCallback } from 'react';
import { Button, Form } from 'react-bootstrap';
import { FileEarmarkText } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import { useUrlFilters } from '../../../../hooks/useUrlFilters';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import {
  getAllRequests,
  changeRequestStatus,
  getAdminActions,
  ACTION_LABELS,
  REQUEST_TRANSITIONS,
} from '../../services/requestService';
import { DOC_TYPES } from '../../constants';
import RequestCard from './RequestCard';
import RequestActionModal from './RequestActionModal';
import ErrorState from '../../../../components/ErrorState';
import PageNav from '../../../../components/PageNav';
import SearchField from '../../../../components/SearchField';
import FilterField from '../../../../components/FilterField';

// Every status of the flow ('pending', 'in_progress', ...), for the status filter.
// A function, because the flow arrives from the server when the app starts.
const allStatuses = () => Object.keys(REQUEST_TRANSITIONS);
// "To process" (= still open) is the default: what the admin has to do.
const DEFAULT_FILTERS = { status: 'open', type: '', search: '', page: '1' };

// 'in_progress' -> 'In progress'
const statusText = (status) => status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');

function AdminRequestQueue() {
  const { showToast } = useNotifications();

  // The filters are in the address; the server filters and sends one page.
  const { filters, setFilter } = useUrlFilters(DEFAULT_FILTERS);
  const load = useCallback(() => getAllRequests(filters), [filters]);
  const { data: result, error, reload } = useLoad(load);
  const handleSearch = useCallback((text) => setFilter('search', text), [setFilter]);

  const [action, setAction] = useState(null); // { request, newStatus } for the action modal

  // Called by RequestActionModal. If the server refuses, the modal shows its message.
  // The SERVER checks the flow, writes the history and notifies the student.
  const handleAction = async (note) => {
    const updated = await changeRequestStatus(action.request.id, action.newStatus, note);
    showToast(`Request moved to "${statusText(updated.status)}". The student was notified.`, 'success');
    setAction(null);
    reload();
  };

  return (
    <>
      <div className="rq-toolbar card-surface">
        <SearchField
          id="rq-search"
          label="Student"
          className="rq-toolbar__search"
          placeholder="Search name or email…"
          value={filters.search}
          onSearch={handleSearch}
        />
        <FilterField label="Status" htmlFor="rq-status" className="rq-toolbar__select">
          <Form.Select
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            id="rq-status"
          >
            <option value="open">To process</option>
            <option value="all">All statuses</option>
            {allStatuses().map((status) => (
              <option key={status} value={status}>
                {statusText(status)}
              </option>
            ))}
          </Form.Select>
        </FilterField>
        <FilterField label="Document" htmlFor="rq-type" className="rq-toolbar__select">
          <Form.Select
            value={filters.type}
            onChange={(e) => setFilter('type', e.target.value)}
            id="rq-type"
          >
            <option value="">All documents</option>
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Form.Select>
        </FilterField>
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}

      {!error && result && result.total === 0 && (
        <EmptyState
          icon={FileEarmarkText}
          title="No requests found"
          message={filters.status === 'open' ? 'Nothing left to process.' : 'Try changing the filters.'}
          action={
            <Button variant="outline-primary" onClick={() => setFilter('status', 'all')}>
              Show all requests
            </Button>
          }
        />
      )}

      {!error && result && result.total > 0 && (
        <div>
          <p className="text-muted-custom small mb-2">
            {result.total} request{result.total > 1 ? 's' : ''}
          </p>
          {result.items.map((request) => (
            <RequestCard key={request.id} request={request} studentName={request.studentName}>
              {/* One button per next status allowed by the flow */}
              {getAdminActions(request).map((newStatus) => (
                <Button
                  key={newStatus}
                  size="sm"
                  variant={newStatus === 'rejected' ? 'outline-danger' : 'primary'}
                  onClick={() => setAction({ request, newStatus })}
                >
                  {ACTION_LABELS[newStatus]}
                </Button>
              ))}
            </RequestCard>
          ))}
          <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="requests" />
        </div>
      )}

      {action && (
        <RequestActionModal
          request={action.request}
          newStatus={action.newStatus}
          studentName={action.request.studentName}
          onConfirm={handleAction}
          onClose={() => setAction(null)}
        />
      )}
    </>
  );
}

export default AdminRequestQueue;
