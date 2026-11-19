// MeetingsList.jsx
// Professor: their meetings in 3 groups:
//  - "To mark":  started but still "booked"  -> buttons Done / No-show
//  - "Upcoming": booked, not started yet      -> button Cancel (with a reason)
//  - "History":  done / no-show / cancelled
// Props:
//   meetings - the professor's bookings
//   students - all students (to show names)
//   onStatus - onStatus(meeting, 'done' | 'no_show')
//   onCancel - onCancel(meeting)

import { Button } from 'react-bootstrap';
import { CalendarCheck } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import { REASONS } from '../../services/bookingService';
import { formatDay, hoursUntil } from '../../utils/dates';

const reasonLabel = (value) => REASONS.find((r) => r.value === value)?.label || value;

function MeetingsList({ meetings, students, onStatus, onCancel }) {
  const studentName = (id) => {
    const s = students.find((st) => st.id === id);
    return s ? `${s.firstName} ${s.lastName}` : 'Unknown student';
  };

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
          <div className="small fw-semibold">{studentName(m.studentId)}</div>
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
                <Button variant="outline-primary" size="sm" onClick={() => onStatus(m, 'done')}>
                  Done
                </Button>
                <Button variant="outline-danger" size="sm" onClick={() => onStatus(m, 'no_show')}>
                  No-show
                </Button>
              </>
            ) : (
              <Button variant="outline-danger" size="sm" onClick={() => onCancel(m)}>
                Cancel
              </Button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {toMark.length > 0 && (
        <>
          <h3 className="bk-section-title">To mark as done / no-show ({toMark.length})</h3>
          {toMark.map(renderMeeting)}
        </>
      )}

      <h3 className="bk-section-title">Upcoming ({upcoming.length})</h3>
      {upcoming.length === 0 && <p className="text-muted-custom">No upcoming meeting.</p>}
      {upcoming.map(renderMeeting)}

      <h3 className="bk-section-title">History ({history.length})</h3>
      {history.length === 0 && <p className="text-muted-custom">Nothing yet.</p>}
      {history.map(renderMeeting)}
    </>
  );
}

export default MeetingsList;
