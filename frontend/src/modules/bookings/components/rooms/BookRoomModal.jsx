// BookRoomModal.jsx
// Form to reserve a room for one hour, or to edit my reservation: purpose + number of people
// (max = capacity).
// Props:
//   room, hour, date
//   reservation - the reservation to edit, or null for a new one
//   onBook  - async onBook({ purpose, people }). If it throws, the error is shown.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { formatDay } from '../../../../utils/dates';

function BookRoomModal({ room, hour, date, reservation = null, onBook, onClose }) {
  const [purpose, setPurpose] = useState(reservation ? reservation.purpose : '');
  const [people, setPeople] = useState(reservation ? reservation.people : 1);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const newErrors = {};
    if (!purpose.trim()) newErrors.purpose = 'Purpose is required.';
    if (!(people >= 1 && people <= room.capacity)) newErrors.people = `Between 1 and ${room.capacity} people.`;
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await onBook({ purpose, people });
    } catch (err) {
      setSaveError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{reservation ? 'Edit reservation' : `Book ${room.name}`}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="bk-summary">
            <strong>{room.name}</strong>
            <span>
              {formatDay(date)}, {hour.start} – {hour.end}
            </span>
            <span>Capacity {room.capacity}</span>
          </div>

          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Form.Group className="mb-3" controlId="roomPurpose">
            <Form.Label>Purpose</Form.Label>
            <Form.Control
              value={purpose}
              maxLength={100}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g. Club meeting, project work"
              isInvalid={!!errors.purpose}
            />
            <Form.Control.Feedback type="invalid">{errors.purpose}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="roomPeople">
            <Form.Label>Number of people</Form.Label>
            <Form.Control
              type="number"
              min={1}
              max={room.capacity}
              value={people}
              // Number(...) because input values are always text
              onChange={(e) => setPeople(Number(e.target.value))}
              isInvalid={!!errors.people}
            />
            <Form.Control.Feedback type="invalid">{errors.people}</Form.Control.Feedback>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : reservation ? 'Save changes' : 'Book'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default BookRoomModal;
