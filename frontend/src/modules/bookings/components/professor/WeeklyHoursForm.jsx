// WeeklyHoursForm.jsx
// Professor: set the office and the weekly free hours (add / remove rows).
// Props:
//   availability - { office, weekly: [{ id, day, start, end }] }
//   onSave       - async onSave(office, rows). If it throws, the error is shown.

import { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import { PlusLg, Trash } from 'react-bootstrap-icons';
import { DAY_NAMES } from '../../../../utils/dates';

// Monday (1) to Saturday (6)
const WORK_DAYS = [1, 2, 3, 4, 5, 6];

// What is wrong with this row ('' = nothing). The server checks the same two rules.
// Two ranges overlap when each one starts before the other ends.
function rowProblem(row, rows) {
  if (row.start >= row.end) return 'The end must be after the start.';
  const overlap = rows.some(
    (other) => other.id !== row.id && other.day === row.day && row.start < other.end && other.start < row.end
  );
  return overlap ? 'These hours overlap with another row of the same day.' : '';
}

function WeeklyHoursForm({ availability, onSave }) {
  const [office, setOffice] = useState(availability.office);
  const [rows, setRows] = useState(availability.weekly);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Change one field of one row.
  const updateRow = (id, field, value) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  };

  const addRow = () => {
    // Date.now() is a simple unique id for a new row
    setRows((current) => [...current, { id: `w${Date.now()}`, day: 1, start: '10:00', end: '11:00' }]);
  };

  const removeRow = (id) => {
    setRows((current) => current.filter((row) => row.id !== id));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (rows.some((row) => rowProblem(row, rows))) return; // the message is already under the row
    setSaving(true);
    setError('');
    try {
      // Sort by day then start time, so the list is tidy next time.
      const sorted = [...rows].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
      await onSave(office, sorted);
      setRows(sorted);
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  return (
    <Form onSubmit={handleSubmit} className="card-surface">
      {error && <Alert variant="danger">{error}</Alert>}

      <Form.Group className="mb-3 bk-office" controlId="office">
        <Form.Label>Office</Form.Label>
        <Form.Control value={office} onChange={(e) => setOffice(e.target.value)} placeholder="e.g. D-215" maxLength={30} />
      </Form.Group>

      <Form.Label>Weekly free hours (split into 15-minute slots)</Form.Label>
      {rows.length === 0 && <p className="text-muted-custom small">No hours yet: students cannot book you.</p>}

      {rows.map((row) => {
        const problem = rowProblem(row, rows);
        return (
          <div key={row.id} className="bk-hours-row">
            <Form.Select
              value={row.day}
              onChange={(e) => updateRow(row.id, 'day', Number(e.target.value))}
              aria-label="Day"
            >
              {WORK_DAYS.map((d) => (
                <option key={d} value={d}>
                  {DAY_NAMES[d]}
                </option>
              ))}
            </Form.Select>
            <Form.Control
              type="time"
              step={900} // 15 minutes, in seconds
              value={row.start}
              onChange={(e) => updateRow(row.id, 'start', e.target.value)}
              isInvalid={problem !== ''}
              aria-label="Start"
            />
            <span className="text-muted-custom">to</span>
            <Form.Control
              type="time"
              step={900}
              value={row.end}
              onChange={(e) => updateRow(row.id, 'end', e.target.value)}
              isInvalid={problem !== ''}
              aria-label="End"
            />
            <Button variant="outline-danger" onClick={() => removeRow(row.id)} aria-label="Remove row">
              <Trash />
            </Button>
            {problem && <div className="bk-hours-row__error small text-danger-custom">{problem}</div>}
          </div>
        );
      })}

      <div className="d-flex flex-wrap gap-2 mt-3">
        <Button variant="outline-primary" onClick={addRow}>
          <PlusLg className="me-1" /> Add hours
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? <Spinner size="sm" animation="border" /> : 'Save'}
        </Button>
      </div>
    </Form>
  );
}

export default WeeklyHoursForm;
