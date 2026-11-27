// AdminRequestQueue.jsx
// Admin view of /requests: all requests, filters (status, type), search by student name,
// and a button for each next status allowed by the flow (REQUEST_TRANSITIONS in the service).

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { Search, FileEarmarkText } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getUsers } from '../../../../services/userService';
import {
  getAllRequests,
  changeRequestStatus,
  getAdminActions,
  getStatusNotification,
  ACTION_LABELS,
  OPEN_STATUSES,
  REQUEST_TRANSITIONS,
} from '../../services/requestService';
import { DOC_TYPES } from '../../constants';
import RequestCard from './RequestCard';
import RequestDetailsModal from './RequestDetailsModal';
import RequestActionModal from './RequestActionModal';

// Every status of the flow ('pending', 'in_progress', ...), for the status filter.
const ALL_STATUSES = Object.keys(REQUEST_TRANSITIONS);
// "To process" (= still open) is the default: what the admin has to do.
const EMPTY_FILTERS = { status: 'open', type: '', search: '' };

// 'in_progress' -> 'In progress'
const statusText = (status) => status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ');

function AdminRequestQueue() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null); // details modal
  const [action, setAction] = useState(null); // { request, newStatus } for the action modal

  // Load requests and users at the same time (users = to show and search student names).
  useEffect(() => {
    Promise.all([getAllRequests(), getUsers()]).then(([requestList, userList]) => {
      setRequests(requestList);
      setUsers(userList);
      setLoading(false);
    });
  }, []);

  const reload = useCallback(async () => {
    setRequests(await getAllRequests());
  }, []);

  // 'u1' -> 'Abdallah Ghalleb'
  const studentName = useCallback(
    (id) => {
      const student = users.find((u) => u.id === id);
      return student ? `${student.firstName} ${student.lastName}` : 'Unknown student';
    },
    [users]
  );

  const handleFilterChange = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  // The list shown, recomputed only when the requests, filters or users change.
  const visibleRequests = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return requests.filter((r) => {
      if (filters.status === 'open' && !OPEN_STATUSES.includes(r.status)) return false;
      if (filters.status !== 'open' && filters.status !== 'all' && r.status !== filters.status) return false;
      if (filters.type && r.type !== filters.type) return false;
      if (search && !studentName(r.studentId).toLowerCase().includes(search)) return false;
      return true;
    });
  }, [requests, filters, studentName]);

  // Called by RequestActionModal. If the service throws, the modal shows the error.
  const handleAction = async (note) => {
    const updated = await changeRequestStatus(action.request.id, action.newStatus, note, user);
    // Tell the student (saved notification, shown in their bell).
    const { title, message } = getStatusNotification(updated);
    notify(updated.studentId, title, message);
    showToast(`Request moved to "${statusText(updated.status)}". The student was notified.`, 'success');
    setAction(null);
    reload();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="rq-toolbar card-surface">
        <InputGroup className="rq-toolbar__search">
          <InputGroup.Text>
            <Search />
          </InputGroup.Text>
          <Form.Control
            placeholder="Search student name…"
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            aria-label="Search student name"
          />
        </InputGroup>
        <Form.Select
          className="rq-toolbar__select"
          value={filters.status}
          onChange={(e) => handleFilterChange('status', e.target.value)}
          aria-label="Status"
        >
          <option value="open">To process</option>
          <option value="all">All statuses</option>
          {ALL_STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusText(status)}
            </option>
          ))}
        </Form.Select>
        <Form.Select
          className="rq-toolbar__select"
          value={filters.type}
          onChange={(e) => handleFilterChange('type', e.target.value)}
          aria-label="Document type"
        >
          <option value="">All documents</option>
          {DOC_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </Form.Select>
      </div>

      {visibleRequests.length === 0 ? (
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
          {visibleRequests.length} request{visibleRequests.length > 1 ? 's' : ''}
        </p>
      )}

      {visibleRequests.map((request) => (
        <RequestCard
          key={request.id}
          request={request}
          studentName={studentName(request.studentId)}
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
          studentName={studentName(selected.studentId)}
          onClose={() => setSelected(null)}
        />
      )}

      {action && (
        <RequestActionModal
          request={action.request}
          newStatus={action.newStatus}
          studentName={studentName(action.request.studentId)}
          onConfirm={handleAction}
          onClose={() => setAction(null)}
        />
      )}
    </>
  );
}

export default AdminRequestQueue;
