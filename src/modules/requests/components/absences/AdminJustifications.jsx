// AdminJustifications.jsx
// Admin view of /absences: justifications to review, with filters (status, course)
// and a search by student name. Approve -> the student loses one absence in that course.

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { Search, FileEarmarkCheck } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getUsers } from '../../../../services/userService';
import { getAllJustifications, approveJustification, rejectJustification } from '../../services/absenceService';
import { formatDate } from '../../constants';
import JustificationCard from './JustificationCard';
import ReviewJustificationModal from './ReviewJustificationModal';

// "Pending" is the default: what the admin has to do.
const EMPTY_FILTERS = { status: 'pending', course: '', search: '' };

function AdminJustifications() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [justifications, setJustifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null); // justification open in the review modal

  useEffect(() => {
    Promise.all([getAllJustifications(), getUsers()]).then(([list, userList]) => {
      setJustifications(list);
      setUsers(userList);
      setLoading(false);
    });
  }, []);

  const reload = useCallback(async () => {
    setJustifications(await getAllJustifications());
  }, []);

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

  // Course codes for the filter, without duplicates (a Set keeps each value once), A→Z.
  const courseCodes = useMemo(
    () => [...new Set(justifications.map((j) => j.course.code))].sort(),
    [justifications]
  );

  const visible = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return justifications.filter((j) => {
      if (filters.status !== 'all' && j.status !== filters.status) return false;
      if (filters.course && j.course.code !== filters.course) return false;
      if (search && !studentName(j.studentId).toLowerCase().includes(search)) return false;
      return true;
    });
  }, [justifications, filters, studentName]);

  // Called by the review modal. If the service throws, the modal shows the error.
  const handleApprove = async (note) => {
    const { justification, course } = await approveJustification(selected.id, note, user);
    notify(
      justification.studentId,
      'Absence justified',
      `Your absence of ${formatDate(justification.absenceDate)} in ${course.code} was approved. ` +
        `You now have ${course.absences}/${course.maxAbsences} absences.`
    );
    showToast(`Approved. ${course.code}: now ${course.absences}/${course.maxAbsences} absences.`, 'success');
    setSelected(null);
    reload();
  };

  const handleReject = async (reason) => {
    const justification = await rejectJustification(selected.id, reason, user);
    notify(
      justification.studentId,
      'Justification rejected',
      `Your justification for ${selected.course.code} (${formatDate(justification.absenceDate)}) was rejected. ` +
        `Reason: ${justification.decisionNote}`
    );
    showToast('Justification rejected. The student was notified.', 'success');
    setSelected(null);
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
          <option value="pending">To review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="all">All statuses</option>
        </Form.Select>
        <Form.Select
          className="rq-toolbar__select"
          value={filters.course}
          onChange={(e) => handleFilterChange('course', e.target.value)}
          aria-label="Course"
        >
          <option value="">All courses</option>
          {courseCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </Form.Select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={FileEarmarkCheck}
          title="No justifications found"
          message={filters.status === 'pending' ? 'Nothing left to review.' : 'Try changing the filters.'}
          action={
            <Button variant="outline-primary" onClick={() => setFilters({ ...EMPTY_FILTERS, status: 'all' })}>
              Show all justifications
            </Button>
          }
        />
      ) : (
        <p className="text-muted-custom small mb-2">
          {visible.length} justification{visible.length > 1 ? 's' : ''}
        </p>
      )}

      {visible.map((j) => (
        <JustificationCard key={j.id} justification={j} studentName={studentName(j.studentId)}>
          <Button
            variant={j.status === 'pending' ? 'primary' : 'outline-primary'}
            size="sm"
            onClick={() => setSelected(j)}
          >
            {j.status === 'pending' ? 'Review' : 'View'}
          </Button>
        </JustificationCard>
      ))}

      {selected && (
        <ReviewJustificationModal
          justification={selected}
          studentName={studentName(selected.studentId)}
          onApprove={handleApprove}
          onReject={handleReject}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

export default AdminJustifications;
