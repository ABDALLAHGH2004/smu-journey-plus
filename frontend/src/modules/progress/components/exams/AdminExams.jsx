// AdminExams.jsx  (Module 4 – Exams, admin view)
// The admin plans the exams:
//   1. "New exam" form: course, type, date, start, end, room (a real room of the campus)
//   2. the list of exams, each with: Auto-assign seats, Delete.
//      The title of an exam opens its page, with the seat list and "Edit"
// The server checks everything (room clash, room capacity) and notifies the students.

import { useState, useCallback } from 'react';
import { Row, Col, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { CalendarEvent, PlusLg, Trash, Magic } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import { useUrlFilters } from '../../../../hooks/useUrlFilters';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ErrorState from '../../../../components/ErrorState';
import PageNav from '../../../../components/PageNav';
import ConfirmModal from '../../../../components/ConfirmModal';
import ActionButton from '../../../../components/ActionButton';
import { getAllExams, createExam, deleteExam, assignSeats } from '../../services/progressService';
import { getProgramCourses } from '../../../bookings/services/bookingService';
import { getRooms } from '../../../bookings/services/roomService';
import { validateExam } from '../../utils/examForm';
import { toDateString, addDays } from '../../../../utils/dates';
import ExamRow from './ExamRow';
import ExamFields from './ExamFields';

// The form starts with a final exam one week from today, 09:00–11:00.
const emptyForm = () => ({
  courseId: '',
  type: 'final',
  date: toDateString(addDays(new Date(), 7)),
  start: '09:00',
  end: '11:00',
  roomId: '',
});

// The courses and the rooms of the two lists of the form.
async function loadFormLists() {
  const [courses, rooms] = await Promise.all([getProgramCourses(), getRooms()]);
  return { courses, rooms };
}

// Upcoming exams first; the choice and the page number are in the address (/exams?when=past&page=2).
const DEFAULT_FILTERS = { when: 'upcoming', page: '1' };

function AdminExams() {
  const { showToast } = useNotifications();

  const lists = useLoad(loadFormLists);
  const { filters, setFilter } = useUrlFilters(DEFAULT_FILTERS);
  const load = useCallback(() => getAllExams(filters), [filters]);
  const { data: result, error, reload } = useLoad(load);
  const past = filters.when === 'past';

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [formError, setFormError] = useState(''); // message of the server (e.g. room clash)
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const handleChange = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  // 1. Create an exam. The server refuses a room that already has an exam at that time.
  const handleCreate = async (event) => {
    event.preventDefault();
    const newErrors = validateExam(form);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setFormError('');
    try {
      const exam = await createExam(form);
      showToast(`${exam.courseCode} exam created. Now assign the seats.`, 'success');
      setForm(emptyForm());
      reload();
    } catch (err) {
      setFormError(err.message);
    }
    setSaving(false);
  };

  // 2. Auto-assign: every enrolled student gets a seat; each one is notified by the server.
  //    Called by an ActionButton (spinner, and a toast if the server refuses: room too small...).
  const handleAutoSeats = async (exam) => {
    const assigned = await assignSeats(exam.id);
    showToast(`${assigned} seat(s) assigned for ${exam.courseCode}. The students were notified.`, 'success');
    reload();
  };

  const handleDelete = async () => {
    await deleteExam(toDelete.id); // if it fails, the dialog shows the server's message
    showToast(past ? 'Exam deleted.' : 'Exam deleted. The seated students were notified.', 'success');
    reload();
  };

  if (lists.error) return <ErrorState error={lists.error} onRetry={lists.reload} />;
  if (!lists.data) return <LoadingSpinner />;
  const { courses, rooms } = lists.data;

  const renderExam = (exam) => (
    <ExamRow key={exam.id} exam={exam}>
      {!past && (
        <ActionButton size="sm" variant="outline-primary" icon={<Magic />} onClick={() => handleAutoSeats(exam)}>
          Auto-assign seats
        </ActionButton>
      )}
      <Button size="sm" variant="outline-danger" onClick={() => setToDelete(exam)} aria-label={`Delete ${exam.courseCode} exam`}>
        <Trash />
      </Button>
    </ExamRow>
  );

  return (
    <>
      {/* ---------- 1. New exam ---------- */}
      <Form noValidate onSubmit={handleCreate} className="card-surface pg-exam-form">
        <h2 className="pg-section-title mt-0">New exam</h2>
        {formError && <Alert variant="danger">{formError}</Alert>}
        <Row className="g-3">
          <Col xs={12} md={6} lg={4}>
            <Form.Group controlId="examCourse">
              <Form.Label>Course</Form.Label>
              <Form.Select value={form.courseId} onChange={(e) => handleChange('courseId', e.target.value)} isInvalid={!!errors.courseId}>
                <option value="">Choose…</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} – {c.name}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">{errors.courseId}</Form.Control.Feedback>
            </Form.Group>
          </Col>
          <ExamFields form={form} errors={errors} rooms={rooms} onChange={handleChange} />
          <Col xs={12} md={6} lg={8} className="d-flex align-items-end">
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? <Spinner size="sm" animation="border" /> : <><PlusLg className="me-1" /> Create exam</>}
            </Button>
          </Col>
        </Row>
      </Form>

      {/* ---------- 2. The exams ---------- */}
      <section>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <h2 className="pg-section-title m-0">
            {past ? 'Past exams' : 'Upcoming exams'}
            {result && ` (${result.total})`}
          </h2>
          <Button variant="outline-secondary" onClick={() => setFilter('when', past ? 'upcoming' : 'past')}>
            {past ? 'Show upcoming exams' : 'Show past exams'}
          </Button>
        </div>

        {error && <ErrorState error={error} onRetry={reload} />}
        {!error && !result && <LoadingSpinner />}
        {!error && result && result.total === 0 && (
          <EmptyState
            icon={CalendarEvent}
            title={past ? 'No past exams' : 'No upcoming exams'}
            message={past ? '' : 'Create an exam with the form above.'}
          />
        )}
        {!error && result && result.items.map(renderExam)}
        {!error && result && (
          <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="exams" />
        )}
      </section>

      <ConfirmModal
        show={toDelete !== null}
        title="Delete exam"
        message={toDelete && `Delete the ${toDelete.courseCode} exam? Its seats are deleted${past ? '' : ' and the students notified'}.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

export default AdminExams;
