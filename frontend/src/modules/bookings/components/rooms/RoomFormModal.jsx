// RoomFormModal.jsx
// Admin: add a room, or edit one.
// Props:
//   room    - the room to edit, or null for a new one
//   onSave  - async onSave(data). If it throws, the error is shown in the form.
//   onClose

import { useState } from 'react';
import { Modal, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';

// One room of each type (the labels of ROOM_TYPES are plural: they are filters).
const TYPES = [
  { value: 'lab', label: 'Lab' },
  { value: 'club', label: 'Club meeting room' },
  { value: 'amphitheater', label: 'Amphitheater' },
];
const MAX_CAPACITY = 1000; // same limit as the server

function RoomFormModal({ room, onSave, onClose }) {
  const [form, setForm] = useState({
    name: room ? room.name : '',
    type: room ? room.type : 'lab',
    capacity: room ? room.capacity : 30,
    building: room ? room.building : '',
    // The server sends a list; the form shows one line: "Projector, Whiteboard"
    equipment: room ? room.equipment.join(', ') : '',
  });
  const [errors, setErrors] = useState({}); // one message per invalid field
  const [saveError, setSaveError] = useState(''); // e.g. this name is already used
  const [saving, setSaving] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const capacity = Number(form.capacity); // input values are always text
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Name is required.';
    if (!form.building.trim()) newErrors.building = 'Building is required.';
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_CAPACITY) {
      newErrors.capacity = `Between 1 and ${MAX_CAPACITY}.`;
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSaving(true);
    setSaveError('');
    try {
      await onSave({ ...form, capacity });
    } catch (error) {
      setSaveError(error.message);
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} centered>
      <Form noValidate onSubmit={handleSubmit}>
        <Modal.Header closeButton>
          <Modal.Title>{room ? 'Edit room' : 'Add a room'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Form.Group className="mb-3" controlId="roomName">
            <Form.Label>Name *</Form.Label>
            <Form.Control
              name="name"
              value={form.name}
              onChange={handleChange}
              maxLength={60}
              placeholder="e.g. Computer Lab 3"
              isInvalid={!!errors.name}
            />
            <Form.Control.Feedback type="invalid">{errors.name}</Form.Control.Feedback>
          </Form.Group>

          <Row className="g-3 mb-3">
            <Col sm={7}>
              <Form.Group controlId="roomType">
                <Form.Label>Type *</Form.Label>
                <Form.Select name="type" value={form.type} onChange={handleChange}>
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col sm={5}>
              <Form.Group controlId="roomCapacity">
                <Form.Label>Capacity *</Form.Label>
                <Form.Control
                  type="number"
                  name="capacity"
                  min={1}
                  max={MAX_CAPACITY}
                  value={form.capacity}
                  onChange={handleChange}
                  isInvalid={!!errors.capacity}
                />
                <Form.Control.Feedback type="invalid">{errors.capacity}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="roomBuilding">
            <Form.Label>Building *</Form.Label>
            <Form.Control
              name="building"
              value={form.building}
              onChange={handleChange}
              maxLength={60}
              placeholder="e.g. Building B"
              isInvalid={!!errors.building}
            />
            <Form.Control.Feedback type="invalid">{errors.building}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="roomEquipment">
            <Form.Label>Equipment (optional)</Form.Label>
            <Form.Control
              name="equipment"
              value={form.equipment}
              onChange={handleChange}
              maxLength={200}
              placeholder="Projector, Whiteboard"
            />
            <Form.Text>Separate with commas.</Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : room ? 'Save changes' : 'Add room'}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default RoomFormModal;
