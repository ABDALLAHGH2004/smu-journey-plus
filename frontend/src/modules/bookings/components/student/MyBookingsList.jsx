// MyBookingsList.jsx
// Student: their office-hours bookings, split into "Upcoming" and "Past".
// Props:
//   bookings   - the student's bookings
//   professors - all professors (to show names)
//   onCancel   - onCancel(booking)

import { Button } from 'react-bootstrap';
import { CalendarCheck } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import { isUpcoming, REASONS, RULES } from '../../services/bookingService';
import { formatDay, hoursUntil } from '../../utils/dates';

const reasonLabel = (value) => REASONS.find((r) => r.value === value)?.label || value;

function MyBookingsList({ bookings, professors, onCancel }) {
  const professorName = (id) => {
    const p = professors.find((prof) => prof.id === id);
    return p ? `${p.firstName} ${p.lastName}` : 'Unknown professor';
  };

  const upcoming = bookings.filter(isUpcoming);
  const past = bookings.filter((b) => !isUpcoming(b)).reverse(); // most recent first

  if (bookings.length === 0) {
    return <EmptyState icon={CalendarCheck} title="No bookings yet" message="Book a slot with a professor." />;
  }

  // One booking row (used for both lists).
  const renderBooking = (b) => {
    const canCancel = isUpcoming(b) && hoursUntil(b.date, b.start) >= RULES.MIN_HOURS_BEFORE;
    return (
      <div key={b.id} className="bk-row card-surface">
        <div className="bk-row__main">
          <div className="bk-row__title">
            {formatDay(b.date)}, {b.start} – {b.end}
            <StatusBadge status={b.status} />
          </div>
          <div className="small">
            {professorName(b.professorId)} · Office {b.office}
          </div>
          <div className="small text-muted-custom">
            {b.course} · {reasonLabel(b.reason)}
          </div>
          {b.message && <div className="small text-muted-custom">“{b.message}”</div>}
          {b.status === 'cancelled' && b.cancelReason && (
            <div className="small text-danger-custom">Reason: {b.cancelReason}</div>
          )}
        </div>
        {isUpcoming(b) && (
          <div className="bk-row__actions">
            <Button variant="outline-danger" size="sm" disabled={!canCancel} onClick={() => onCancel(b)}>
              Cancel
            </Button>
            {!canCancel && <div className="small text-muted-custom">Too late to cancel</div>}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <h2 className="bk-section-title">Upcoming ({upcoming.length})</h2>
      {upcoming.length === 0 && <p className="text-muted-custom">No upcoming meeting.</p>}
      {upcoming.map(renderBooking)}

      <h2 className="bk-section-title">Past & cancelled ({past.length})</h2>
      {past.length === 0 && <p className="text-muted-custom">Nothing yet.</p>}
      {past.map(renderBooking)}
    </>
  );
}

export default MyBookingsList;
