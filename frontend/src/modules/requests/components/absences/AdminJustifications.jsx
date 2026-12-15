// AdminJustifications.jsx
// Admin view of /absences: justifications to review, with filters (status, course)
// and a search by student name, all applied by the SERVER. Approve -> the student loses one absence in that course.

import { useState, useCallback } from 'react';
import { Button, Form } from 'react-bootstrap';
import { FileEarmarkCheck } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import { useUrlFilters } from '../../../../hooks/useUrlFilters';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getAllJustifications, approveJustification, rejectJustification } from '../../services/absenceService';
import { getProgramCourses } from '../../../bookings/services/bookingService';
import JustificationCard from './JustificationCard';
import ReviewJustificationModal from './ReviewJustificationModal';
import ErrorState from '../../../../components/ErrorState';
import PageNav from '../../../../components/PageNav';
import SearchField from '../../../../components/SearchField';
import FilterField from '../../../../components/FilterField';

// "Pending" is the default: what the admin has to do.
const DEFAULT_FILTERS = { status: 'pending', course: '', search: '', page: '1' };

function AdminJustifications() {
  const { showToast } = useNotifications();

  // The filters are in the address; the server filters and sends one page.
  const { filters, setFilter } = useUrlFilters(DEFAULT_FILTERS);
  const load = useCallback(() => getAllJustifications(filters), [filters]);
  const { data: result, error, reload } = useLoad(load);
  const { data: courses } = useLoad(getProgramCourses); // for the "Course" filter
  const handleSearch = useCallback((text) => setFilter('search', text), [setFilter]);

  const [selected, setSelected] = useState(null); // justification open in the review modal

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

  return (
    <>
      <div className="rq-toolbar card-surface">
        <SearchField
          id="ab-search"
          label="Student"
          className="rq-toolbar__search"
          placeholder="Search name or email…"
          value={filters.search}
          onSearch={handleSearch}
        />
        <FilterField label="Status" htmlFor="ab-status" className="rq-toolbar__select">
          <Form.Select
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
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
            onChange={(e) => setFilter('course', e.target.value)}
            id="ab-course"
          >
            <option value="">All courses</option>
            {(courses || []).map((course) => (
              <option key={course.id} value={course.id}>
                {course.code}
              </option>
            ))}
          </Form.Select>
        </FilterField>
      </div>

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}

      {!error && result && result.total === 0 && (
        <EmptyState
          icon={FileEarmarkCheck}
          title="No justifications found"
          message={filters.status === 'pending' ? 'Nothing left to review.' : 'Try changing the filters.'}
          action={
            <Button variant="outline-primary" onClick={() => setFilter('status', 'all')}>
              Show all justifications
            </Button>
          }
        />
      )}

      {!error && result && result.total > 0 && (
        <div>
          <p className="text-muted-custom small mb-2">
            {result.total} justification{result.total > 1 ? 's' : ''}
          </p>
          {result.items.map((j) => (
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
          <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="justifications" />
        </div>
      )}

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
