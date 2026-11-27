// RequestActionModal.jsx
// Admin: confirm moving a request to its next status, with an optional note.
// For a rejection the note is the reason, so it is required.
// Props:
//   request     - the request
//   newStatus   - the status chosen by the admin ('in_progress', 'ready', 'collected' or 'rejected')
//   studentName - who made the request
//   onConfirm   - async onConfirm(note). If it throws, the error is shown.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import StatusBadge from '../../../../components/StatusBadge';
import { ACTION_LABELS } from '../../services/requestService';
import { getDocLabel } from '../../constants';

function RequestActionModal({ request, newStatus, studentName, onConfirm, onClose }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isReject = newStatus === 'rejected';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isReject && !note.trim()) {
      setError('Please give a reason for the rejection.');
      return;
    }
    setSaving(true);
    try {
      await onConfirm(note);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{ACTION_LABELS[newStatus]}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="d-flex flex-wrap align-items-center gap-2">
            <span>
              {getDocLabel(request)} for {studentName}:
            </span>
            <StatusBadge status={request.status} /> → <StatusBadge status={newStatus} />
          </p>
          <p className="small text-muted-custom">The student will be notified.</p>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group controlId="requestNote">
            <Form.Label>{isReject ? 'Reason *' : 'Note for the student (optional)'}</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isReject ? 'e.g. This document is not issued by the university' : 'e.g. Collect it at the registrar\'s office'}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant={isReject ? 'danger' : 'primary'} disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : ACTION_LABELS[newStatus]}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default RequestActionModal;
