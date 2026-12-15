// MeetingsList.jsx
// Professor: their meetings in 3 groups:
//  - "To mark":  started but still "booked"  -> buttons Done / No-show
//  - "Upcoming": booked, not started yet      -> button Cancel (with a reason)
//  - "History":  done / no-show / cancelled -> button Delete
// Props:
//   meetings - the professor's bookings
//   onStatus - async onStatus(meeting, 'done' | 'no_show')
//   onCancel - onCancel(meeting)
//   onDelete - onDelete(meeting)

import { Button } from 'react-bootstrap';
import { CalendarCheck, Trash } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import ActionButton from '../../../../components/ActionButton';
import { REASONS } from '../../services/bookingService';
import { formatDay, hoursUntil } from '../../../../utils/dates';

const reasonLabel = (value) => REASONS.find((r) => r.value === value)?.label || value;

function MeetingsList({ meetings, onStatus, onCancel, onDelete }) {
  if (meetings.length === 0) {
    return <EmptyState icon={CalendarCheck} title="No meetings yet" message="Students will appear here when they book." />;
  }

  const hasStarted = (m) => hoursUntil(m.date, m.start) <= 0;
  const toMark = meetings.filter((m) => m.status === 'booked' && hasStarted(m));
  const upcoming = meetings.filter((m) => m.status === 'booked' && !hasStarted(m));
  const history = meetings.filter((m) => m.status !== 'booked').reverse(); // most recent first

  const renderMeeting = (m) => {
    return (
      <div key={m.id} className="bk-row card-surface">
        <div className="bk-row__main">
          <div className="bk-row__title">
            {formatDay(m.date)}, {m.start} – {m.end}
            <StatusBadge status={m.status} />
          </div>
          {/* the server sends the student's name with each meeting */}
          <div className="small fw-semibold">{m.studentName || 'Unknown student'}</div>
          <div className="small text-muted-custom">
            {m.course} · {reasonLabel(m.reason)}
          </div>
          {m.message && <div className="small text-muted-custom">“{m.message}”</div>}
          {m.status === 'cancelled' && m.cancelReason && (
            <div className="small text-danger-custom">Reason: {m.cancelReason}</div>
          )}
        </div>

        {m.status === 'booked' && (
          <div className="bk-row__actions">
            {hasStarted(m) ? (
              <>
                <ActionButton variant="outline-primary" size="sm" onClick={() => onStatus(m, 'done')}>
                  Done
                </ActionButton>
                <ActionButton variant="outline-danger" size="sm" onClick={() => onStatus(m, 'no_show')}>
                  No-show
                </ActionButton>
              </>
            ) : (
              <Button variant="outline-danger" size="sm" onClick={() => onCancel(m)}>
                Cancel
              </Button>
            )}
          </div>
        )}
        {m.status !== 'booked' && (
          <div className="bk-row__actions">
            <Button variant="outline-danger" size="sm" onClick={() => onDelete(m)} aria-label="Delete this meeting">
              <Trash />
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {toMark.length > 0 && (
        <>
          <h2 className="bk-section-title">To mark as done / no-show ({toMark.length})</h2>
          {toMark.map(renderMeeting)}
        </>
      )}

      <h2 className="bk-section-title">Upcoming ({upcoming.length})</h2>
      {upcoming.length === 0 && <p className="text-muted-custom">No upcoming meeting.</p>}
      {upcoming.map(renderMeeting)}

      <h2 className="bk-section-title">History ({history.length})</h2>
      {history.length === 0 && <p className="text-muted-custom">Nothing yet.</p>}
      {history.map(renderMeeting)}
    </>
  );
}

export default MeetingsList;
