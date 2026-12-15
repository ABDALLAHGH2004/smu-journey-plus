// ExamFields.jsx
// The fields shared by "New exam" (AdminExams) and "Edit exam" (ExamFormModal): type, date,
// start, end, room. They are columns: put them inside a <Row>.
// Props:
//   form     - { type, date, start, end, roomId }
//   errors   - one message per invalid field (see utils/examForm.js)
//   rooms    - the rooms of the campus
//   onChange - onChange(fieldName, newValue)

import { Col, Form } from 'react-bootstrap';
import { EXAM_TYPES } from '../../constants';
import { todayString } from '../../../../utils/dates';

function ExamFields({ form, errors, rooms, onChange }) {
  return (
    <>
      <Col xs={6} md={6} lg={2}>
        <Form.Group controlId="examType">
          <Form.Label>Type</Form.Label>
          <Form.Select value={form.type} onChange={(e) => onChange('type', e.target.value)}>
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
          <Form.Control
            type="date"
            min={todayString()}
            value={form.date}
            onChange={(e) => onChange('date', e.target.value)}
            isInvalid={!!errors.date}
          />
          <Form.Control.Feedback type="invalid">{errors.date}</Form.Control.Feedback>
        </Form.Group>
      </Col>
      <Col xs={6} md={4} lg={2}>
        <Form.Group controlId="examStart">
          <Form.Label>Start</Form.Label>
          <Form.Control
            type="time"
            value={form.start}
            onChange={(e) => onChange('start', e.target.value)}
            isInvalid={!!errors.start}
          />
          <Form.Control.Feedback type="invalid">{errors.start}</Form.Control.Feedback>
        </Form.Group>
      </Col>
      <Col xs={6} md={4} lg={2}>
        <Form.Group controlId="examEnd">
          <Form.Label>End</Form.Label>
          <Form.Control
            type="time"
            value={form.end}
            onChange={(e) => onChange('end', e.target.value)}
            isInvalid={!!errors.end}
          />
          <Form.Control.Feedback type="invalid">{errors.end}</Form.Control.Feedback>
        </Form.Group>
      </Col>
      <Col xs={12} md={6} lg={4}>
        <Form.Group controlId="examRoom">
          <Form.Label>Room</Form.Label>
          <Form.Select
            value={form.roomId}
            onChange={(e) => onChange('roomId', e.target.value)}
            isInvalid={!!errors.roomId}
          >
            <option value="">Choose…</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.capacity} seats)
              </option>
            ))}
          </Form.Select>
          <Form.Control.Feedback type="invalid">{errors.roomId}</Form.Control.Feedback>
        </Form.Group>
      </Col>
    </>
  );
}

export default ExamFields;
