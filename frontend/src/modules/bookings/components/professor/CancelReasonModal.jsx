// CancelReasonModal.jsx
// Professor: cancel a meeting. A reason is required (it is sent to the student).
// (ConfirmModal has no text field, so this small modal is used instead.)
// Props:
//   meeting   - the meeting to cancel
//   onConfirm - async onConfirm(reason). If it throws, the error is shown.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Spinner } from 'react-bootstrap';
import { formatDay } from '../../../../utils/dates';

function CancelReasonModal({ meeting, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError('Please give a reason for the student.');
      return;
    }
    setSaving(true);
    try {
      await onConfirm(reason);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>Cancel meeting</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            {formatDay(meeting.date)}, {meeting.start} – {meeting.end}. The student will be notified with your reason.
          </p>
          <Form.Group controlId="cancelReason">
            <Form.Label>Reason</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              maxLength={200}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Department meeting moved to this time"
              isInvalid={error !== ''}
            />
            <Form.Control.Feedback type="invalid">{error}</Form.Control.Feedback>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Keep meeting
          </Button>
          <Button type="submit" variant="danger" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : 'Cancel meeting'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default CancelReasonModal;
