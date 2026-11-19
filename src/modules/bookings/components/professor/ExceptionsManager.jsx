// ExceptionsManager.jsx
// Professor: dates when they are away ("days off"). No slots are offered on those dates,
// and meetings already booked that day are cancelled (the page notifies the students).
// Props:
//   exceptions - [{ date, reason }]
//   onAdd      - async onAdd(date, reason). If it throws, the error is shown.
//   onRemove   - onRemove(date)

import { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import { formatDay, todayString } from '../../utils/dates';

function ExceptionsManager({ exceptions, onAdd, onRemove }) {
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Only today and future days off, sorted by date.
  const upcoming = exceptions
    .filter((e) => e.date >= todayString())
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!date) {
      setError('Choose a date.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAdd(date, reason);
      setDate('');
      setReason('');
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  return (
    <div className="card-surface">
      <Form onSubmit={handleSubmit}>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="bk-toolbar__row">
          <Form.Control
            type="date"
            min={todayString()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Day off date"
            className="bk-date"
          />
          <Form.Control
            placeholder="Reason (optional, sent to students)"
            value={reason}
            maxLength={100}
            onChange={(e) => setReason(e.target.value)}
            aria-label="Reason"
            className="bk-toolbar__grow"
          />
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Spinner size="sm" animation="border" /> : 'Add day off'}
          </Button>
        </div>
        <Form.Text className="text-muted-custom">
          Meetings already booked that day will be cancelled and the students notified.
        </Form.Text>
      </Form>

      <h3 className="bk-section-title">Upcoming days off</h3>
      {upcoming.length === 0 && <p className="text-muted-custom mb-0">None.</p>}
      {upcoming.map((e) => (
        <div key={e.date} className="bk-exception">
          <span>
            <strong>{formatDay(e.date)}</strong>
            {e.reason && <span className="text-muted-custom"> · {e.reason}</span>}
          </span>
          <Button variant="outline-danger" size="sm" onClick={() => onRemove(e.date)} aria-label="Remove day off">
            <Trash />
          </Button>
        </div>
      ))}
    </div>
  );
}

export default ExceptionsManager;
