// ExceptionsManager.jsx
// Professor: dates when they are away ("days off"). No slots are offered on those dates,
// and meetings already booked that day are cancelled (the page notifies the students).
// Props:
//   exceptions - [{ date, reason }]
//   onAdd      - async onAdd(date, reason). If it throws, the error is shown.
//   onRemove   - async onRemove(date)

import { useState } from 'react';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import { Trash } from 'react-bootstrap-icons';
import ActionButton from '../../../../components/ActionButton';
import { formatDay, todayString } from '../../../../utils/dates';

function ExceptionsManager({ exceptions, onAdd, onRemove }) {
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [dateError, setDateError] = useState(''); // under the date field
  const [error, setError] = useState(''); // message of the server
  const [saving, setSaving] = useState(false);

  // Only today and future days off, sorted by date.
  const upcoming = exceptions
    .filter((e) => e.date >= todayString())
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problem = !date ? 'Choose a date.' : date < todayString() ? 'Choose today or a later day.' : '';
    setDateError(problem);
    if (problem) return;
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
            isInvalid={dateError !== ''}
            aria-describedby="dayoff-error"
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
        {dateError && (
          <div id="dayoff-error" className="small text-danger-custom">
            {dateError}
          </div>
        )}
        <Form.Text className="text-muted-custom">
          Meetings already booked that day will be cancelled and the students notified.
        </Form.Text>
      </Form>

      <h2 className="bk-section-title">Upcoming days off</h2>
      {upcoming.length === 0 && <p className="text-muted-custom mb-0">None.</p>}
      {upcoming.map((e) => (
        <div key={e.date} className="bk-exception">
          <span>
            <strong>{formatDay(e.date)}</strong>
            {e.reason && <span className="text-muted-custom"> · {e.reason}</span>}
          </span>
          <ActionButton
            variant="outline-danger"
            size="sm"
            icon={<Trash />}
            onClick={() => onRemove(e.date)}
            aria-label={`Remove the day off of ${formatDay(e.date)}`}
          />
        </div>
      ))}
    </div>
  );
}

export default ExceptionsManager;
