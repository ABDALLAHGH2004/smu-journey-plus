// ExamFormModal.jsx
// Admin: change the type, the date, the hours or the room of an exam that has not started.
// The course can't change (the seats belong to its students). The server notifies the students
// who already have a seat.
// Props:
//   exam    - the exam to edit
//   onSave  - async onSave({ type, date, start, end, roomId }). If it throws, the error is shown.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row } from 'react-bootstrap';
import { useLoad } from '../../../../hooks/useLoad';
import { getRooms } from '../../../bookings/services/roomService';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import { validateExam } from '../../utils/examForm';
import ExamFields from './ExamFields';

function ExamFormModal({ exam, onSave, onClose }) {
  const { data: rooms, error, reload } = useLoad(getRooms);
  const [form, setForm] = useState({
    type: exam.type,
    date: exam.date,
    start: exam.start,
    end: exam.end,
    roomId: exam.roomId || '', // null if the room was deleted
  });
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [saveError, setSaveError] = useState(''); // e.g. the room is taken at that time
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = validateExam(form, false);
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await onSave(form);
    } catch (err) {
      setSaveError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Edit the {exam.courseCode} exam</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <ErrorState error={error} onRetry={reload} />}
          {!error && !rooms && <LoadingSpinner />}
          {!error && rooms && (
            <>
              {saveError && <Alert variant="danger">{saveError}</Alert>}
              {exam.studentCount > 0 && <p className="pg-small">The students who have a seat will be notified.</p>}
              <Row className="g-3 pg-exam-fields">
                <ExamFields
                  form={form}
                  errors={errors}
                  rooms={rooms}
                  onChange={(name, value) => setForm({ ...form, [name]: value })}
                />
              </Row>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving || !rooms}>
            {saving ? <Spinner size="sm" animation="border" /> : 'Save changes'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default ExamFormModal;
