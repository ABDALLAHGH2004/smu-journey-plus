// AdminJustifications.jsx
// Admin view of /absences: justifications to review, with filters (status, course)
// and a search by student name. Approve -> the student loses one absence in that course.

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Button, Form, InputGroup } from 'react-bootstrap';
import { Search, FileEarmarkCheck } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getAllJustifications, approveJustification, rejectJustification } from '../../services/absenceService';
import JustificationCard from './JustificationCard';
import ReviewJustificationModal from './ReviewJustificationModal';
import FilterField from '../../../../components/FilterField';

// "Pending" is the default: what the admin has to do.
const EMPTY_FILTERS = { status: 'pending', course: '', search: '' };

function AdminJustifications() {
  const { showToast } = useNotifications();

  const [justifications, setJustifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState(null); // justification open in the review modal

  useEffect(() => {
    getAllJustifications().then((list) => {
      setJustifications(list);
      setLoading(false);
    });
  }, []);

  const reload = useCallback(async () => {
    setJustifications(await getAllJustifications());
  }, []);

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
      if (search && !j.studentName.toLowerCase().includes(search)) return false;
      return true;
    });
  }, [justifications, filters]);

  // Called by the review modal. If the server refuses, the modal shows its message.
  // The SERVER removes the absence and notifies the student.
  const handleApprove = async () => {
    const { absences } = await approveJustification(selected.id);
    showToast(`Approved. ${selected.course.code}: the student now has ${absences} absence(s).`, 'success');
    setSelected(null);
    reload();
  };

  const handleReject = async (reason) => {
    await rejectJustification(selected.id, reason);
    showToast('Justification rejected. The student was notified.', 'success');
    setSelected(null);
    reload();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <div className="rq-toolbar card-surface">
        <FilterField label="Student" htmlFor="ab-search" className="rq-toolbar__search">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              id="ab-search"
              placeholder="Search student name…"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </InputGroup>
        </FilterField>
        <FilterField label="Status" htmlFor="ab-status" className="rq-toolbar__select">
          <Form.Select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            id="ab-status"
          >
            <option value="pending">To review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All statuses</option>
          </Form.Select>
        </FilterField>
        <FilterField label="Course" htmlFor="ab-course" className="rq-toolbar__select">
          <Form.Select
            value={filters.course}
            onChange={(e) => handleFilterChange('course', e.target.value)}
            id="ab-course"
          >
            <option value="">All courses</option>
            {courseCodes.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </Form.Select>
        </FilterField>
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
        <JustificationCard key={j.id} justification={j} studentName={j.studentName}>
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
          studentName={selected.studentName}
          onApprove={handleApprove}
          onReject={handleReject}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

export default AdminJustifications;
