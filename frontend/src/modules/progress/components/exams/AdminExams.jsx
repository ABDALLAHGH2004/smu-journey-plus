// AdminExams.jsx  (Module 4 – Exams, admin view)
// The admin plans the exams:
//   1. "New exam" form: course, type, date, start, end, room (a real room of the campus)
//   2. the list of exams, each with: Auto-assign seats, Delete.
//      The title of an exam opens its page, with the seat list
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
import { getAllExams, createExam, deleteExam, autoAssignSeats } from '../../services/progressService';
import { getProgramCourses } from '../../../bookings/services/bookingService';
import { getRooms } from '../../../bookings/services/roomService';
import { EXAM_TYPES } from '../../constants';
import { toDateString, addDays } from '../../utils/dates';
import ExamRow from './ExamRow';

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
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null); // exam whose seats are being assigned
  const [toDelete, setToDelete] = useState(null);

  const handleChange = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  // 1. Create an exam. The server refuses a room that already has an exam at that time.
  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.courseId || !form.roomId) {
      setFormError('Choose a course and a room.');
      return;
    }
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
  const handleAutoSeats = async (exam) => {
    setBusyId(exam.id);
    try {
      const assigned = await autoAssignSeats(exam.id);
      showToast(`${assigned} seat(s) assigned for ${exam.courseCode}. The students were notified.`, 'success');
      reload();
    } catch (err) {
      showToast(err.message, 'danger');
    }
    setBusyId(null);
  };

  const handleDelete = async () => {
    await deleteExam(toDelete.id); // if it fails, the dialog shows the server's message
    showToast('Exam deleted. The seated students were notified.', 'success');
    reload();
  };

  if (lists.error) return <ErrorState error={lists.error} onRetry={lists.reload} />;
  if (!lists.data) return <LoadingSpinner />;
  const { courses, rooms } = lists.data;

  const renderExam = (exam) => (
    <ExamRow key={exam.id} exam={exam}>
      <Button size="sm" variant="primary" onClick={() => handleAutoSeats(exam)} disabled={busyId === exam.id}>
        {busyId === exam.id ? <Spinner size="sm" animation="border" /> : <Magic className="me-1" />}
        Auto-assign seats
      </Button>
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
              <Form.Select value={form.courseId} onChange={(e) => handleChange('courseId', e.target.value)}>
                <option value="">Choose…</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} – {c.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={6} lg={2}>
            <Form.Group controlId="examType">
              <Form.Label>Type</Form.Label>
              <Form.Select value={form.type} onChange={(e) => handleChange('type', e.target.value)}>
                {Object.entries(EXAM_TYPES).map(([value, type]) => (
                  <option key={value} value={value}>
                    {type.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col xs={6} md={4} lg={2}>
            <Form.Group controlId="examDate">
              <Form.Label>Date</Form.Label>
              <Form.Control type="date" value={form.date} onChange={(e) => handleChange('date', e.target.value)} />
            </Form.Group>
          </Col>
          <Col xs={6} md={4} lg={2}>
            <Form.Group controlId="examStart">
              <Form.Label>Start</Form.Label>
              <Form.Control type="time" value={form.start} onChange={(e) => handleChange('start', e.target.value)} />
            </Form.Group>
          </Col>
          <Col xs={6} md={4} lg={2}>
            <Form.Group controlId="examEnd">
              <Form.Label>End</Form.Label>
              <Form.Control type="time" value={form.end} onChange={(e) => handleChange('end', e.target.value)} />
            </Form.Group>
          </Col>
          <Col xs={12} md={6} lg={4}>
            <Form.Group controlId="examRoom">
              <Form.Label>Room</Form.Label>
              <Form.Select value={form.roomId} onChange={(e) => handleChange('roomId', e.target.value)}>
                <option value="">Choose…</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.capacity} seats)
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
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
        message={toDelete && `Delete the ${toDelete.courseCode} exam? Its seats are deleted and the students notified.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

export default AdminExams;
