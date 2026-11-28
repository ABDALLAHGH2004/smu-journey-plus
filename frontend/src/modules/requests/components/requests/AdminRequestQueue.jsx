// AdminRequestQueue.jsx
// Admin view of /requests: all requests, filters (status, type), search by student name
// (filtered by the SERVER), and a button for each next status allowed by the flow
// (REQUEST_TRANSITIONS, sent by the server in /api/config).

import { useState, useEffect, useCallback } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { Search, FileEarmarkText } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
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
import RequestDetailsModal from './RequestDetailsModal';
import RequestActionModal from './RequestActionModal';
import FilterField from '../../../../components/FilterField';

// Every status of the flow ('pending', 'in_progress', ...), for the status filter.
// A function, because the flow arrives from the server when the app starts.
const allStatuses = () => Object.keys(REQUEST_TRANSITIONS);
// "To process" (= still open) is the default: what the admin has to do.
const EMPTY_FILTERS = { status: 'open', type: '', search: '' };

// 'in_progress' -> 'In progress'
const statusText = (status) => status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');

function AdminRequestQueue() {
  const { showToast } = useNotifications();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null); // details modal
  const [action, setAction] = useState(null); // { request, newStatus } for the action modal

  // Ask the server for the requests matching the filters, when the page opens and every time
  // a filter changes. The search waits 300 ms after the last key (clearTimeout in the cleanup).
  useEffect(() => {
    const timer = setTimeout(() => {
      getAllRequests(filters).then((list) => {
        setRequests(list);
        setLoading(false);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const reload = useCallback(async () => {
    setRequests(await getAllRequests(filters));
  }, [filters]);

  const handleFilterChange = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  // Called by RequestActionModal. If the server refuses, the modal shows its message.
  // The SERVER checks the flow, writes the history and notifies the student.
  const handleAction = async (note) => {
    const updated = await changeRequestStatus(action.request.id, action.newStatus, note);
    showToast(`Request moved to "${statusText(updated.status)}". The student was notified.`, 'success');
    setAction(null);
    reload();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="rq-toolbar card-surface">
        <FilterField label="Student" htmlFor="rq-search" className="rq-toolbar__search">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              id="rq-search"
              placeholder="Search student name…"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </InputGroup>
        </FilterField>
        <FilterField label="Status" htmlFor="rq-status" className="rq-toolbar__select">
          <Form.Select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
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
            onChange={(e) => handleFilterChange('type', e.target.value)}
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

      {requests.length === 0 ? (
        <EmptyState
          icon={FileEarmarkText}
          title="No requests found"
          message={filters.status === 'open' ? 'Nothing left to process.' : 'Try changing the filters.'}
          action={
            <Button variant="outline-primary" onClick={() => setFilters({ ...EMPTY_FILTERS, status: 'all' })}>
              Show all requests
            </Button>
          }
        />
      ) : (
        <p className="text-muted-custom small mb-2">
          {requests.length} request{requests.length > 1 ? 's' : ''}
        </p>
      )}

      {requests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          studentName={request.studentName}
          onDetails={() => setSelected(request)}
        >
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

      {selected && (
        <RequestDetailsModal
          request={selected}
          studentName={selected.studentName}
          onClose={() => setSelected(null)}
        />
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
