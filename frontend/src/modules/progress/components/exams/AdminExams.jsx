// AdminExams.jsx  (Module 4 – Exams, admin view)
// The admin plans the exams:
//   1. "New exam" form: course, type, date, start, end, room (a real room of the campus)
//   2. the list of exams, each with: Auto-assign seats, Seats (the seat list), Delete
// The server checks everything (room clash, room capacity) and notifies the students.

import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Form, Button, Alert, Spinner, Modal, Table } from 'react-bootstrap';
import { CalendarEvent, PlusLg, Grid3x3Gap, Trash, Magic } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getAllExams, createExam, deleteExam, getExamSeats, autoAssignSeats, isUpcomingExam } from '../../services/progressService';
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

function AdminExams() {
  const { showToast } = useNotifications();

  const [exams, setExams] = useState(null); // null = still loading
  const [courses, setCourses] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null); // exam whose seats are being assigned
  const [seatsOf, setSeatsOf] = useState(null); // { exam, seats } for the seats modal
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    Promise.all([getAllExams(), getProgramCourses(), getRooms()]).then(([examList, courseList, roomList]) => {
      setExams(examList);
      setCourses(courseList);
      setRooms(roomList);
    });
  }, []);

  const reload = useCallback(async () => setExams(await getAllExams()), []);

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
    } catch (error) {
      setFormError(error.message);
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
    } catch (error) {
      showToast(error.message, 'danger');
    }
    setBusyId(null);
  };

  const handleShowSeats = async (exam) => {
    setSeatsOf({ exam, seats: await getExamSeats(exam.id) });
  };

  const handleDelete = async () => {
    try {
      await deleteExam(toDelete.id);
      showToast('Exam deleted. The seated students were notified.', 'success');
      reload();
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  if (!exams) return <LoadingSpinner />;

  const upcoming = exams.filter(isUpcomingExam);
  const past = exams.filter((e) => !isUpcomingExam(e)).reverse();

  const renderExam = (exam) => (
    <ExamRow key={exam.id} exam={exam}>
      <Button size="sm" variant="primary" onClick={() => handleAutoSeats(exam)} disabled={busyId === exam.id}>
        {busyId === exam.id ? <Spinner size="sm" animation="border" /> : <Magic className="me-1" />}
        Auto-assign seats
      </Button>
      <Button size="sm" variant="outline-primary" onClick={() => handleShowSeats(exam)} disabled={exam.studentCount === 0}>
        <Grid3x3Gap className="me-1" /> Seats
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
        <h3 className="pg-section-title mt-0">New exam</h3>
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
      {exams.length === 0 && <EmptyState icon={CalendarEvent} title="No exams yet" message="Create the first exam above." />}

      {exams.length > 0 && (
        <>
          <h3 className="pg-section-title">Upcoming exams ({upcoming.length})</h3>
          {upcoming.length === 0 && <p className="pg-small">No upcoming exams.</p>}
          {upcoming.map(renderExam)}

          <h3 className="pg-section-title">Past exams ({past.length})</h3>
          {past.length === 0 && <p className="pg-small">No past exams.</p>}
          {past.map(renderExam)}
        </>
      )}

      {/* Seat list */}
      {seatsOf && (
        <Modal show onHide={() => setSeatsOf(null)} centered scrollable>
          <Modal.Header closeButton>
            <Modal.Title>
              Seats · {seatsOf.exam.courseCode} {EXAM_TYPES[seatsOf.exam.type].label.toLowerCase()}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="pg-small">
              {seatsOf.exam.room} · {seatsOf.seats.length} / {seatsOf.exam.capacity} seats used
            </p>
            <Table size="sm" className="pg-table">
              <thead>
                <tr>
                  <th>Seat</th>
                  <th>Student</th>
                </tr>
              </thead>
              <tbody>
                {seatsOf.seats.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-semibold">{s.seat}</td>
                    <td>
                      {s.student.lastName} {s.student.firstName}
                      <div className="pg-small">{s.student.email}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Modal.Body>
        </Modal>
      )}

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
