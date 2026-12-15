// BookSlotModal.jsx
// Student: form to book one office-hours slot, or to edit what an upcoming meeting is about
// (another time = cancel and book again).
// Props:
//   professor - the professor
//   slot      - { date, start, end }
//   courses   - the student's courses (from courseService)
//   booking   - the booking to edit, or null for a new one
//   onBook    - async onBook({ course, reason, message }). If it throws, the error is shown here.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { REASONS } from '../../services/bookingService';
import { formatDay } from '../../../../utils/dates';

function BookSlotModal({ professor, slot, courses, booking = null, onBook, onClose }) {
  // The professor's own courses first, then the others.
  const sortedCourses = [
    ...courses.filter((c) => c.professorId === professor.id),
    ...courses.filter((c) => c.professorId !== professor.id),
  ];
  const firstCourse = sortedCourses[0];

  // A new booking starts on the professor's course; an edit starts with the saved values.
  const firstName = firstCourse ? `${firstCourse.code} – ${firstCourse.name}` : 'Other';
  const [course, setCourse] = useState(booking ? booking.course : firstName);
  const [reason, setReason] = useState(booking ? booking.reason : 'course_question');
  const [message, setMessage] = useState(booking ? booking.message : '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onBook({ course, reason, message: message.trim() });
    } catch (err) {
      // e.g. "this slot was just booked by someone else" or "max 2 meetings"
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{booking ? 'Edit meeting' : 'Book office hours'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="bk-summary">
            <strong>
              {professor.firstName} {professor.lastName}
            </strong>
            <span>
              {formatDay(slot.date)}, {slot.start} – {slot.end}
            </span>
            {professor.office && <span>Office {professor.office}</span>}
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <Form.Group className="mb-3" controlId="bookCourse">
            <Form.Label>Course</Form.Label>
            <Form.Select value={course} onChange={(e) => setCourse(e.target.value)}>
              {sortedCourses.map((c) => (
                <option key={c.id} value={`${c.code} – ${c.name}`}>
                  {c.code} – {c.name}
                </option>
              ))}
              <option value="Other">Other (not a course)</option>
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-3" controlId="bookReason">
            <Form.Label>Reason</Form.Label>
            <Form.Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Form.Group controlId="bookMessage">
            <Form.Label>Message (optional)</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              maxLength={300}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What do you want to talk about?"
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : booking ? 'Save changes' : 'Book'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default BookSlotModal;
