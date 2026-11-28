// ReservationsList.jsx
// A list of room reservations with a Cancel button.
// Used for "My reservations" and, for the admin, "All reservations".
// Props:
//   reservations - list to show (the server sends the room name, and for the admin who booked)
//   showOwner    - true to show who booked (admin view)
//   onCancel     - onCancel(reservation)

import { Button } from 'react-bootstrap';
import { DoorOpen } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import { formatDay, hoursUntil } from '../../utils/dates';

function ReservationsList({ reservations, showOwner = false, onCancel }) {
  if (reservations.length === 0) {
    return <EmptyState icon={DoorOpen} title="No reservations" />;
  }

  return reservations.map((r) => {
    const canCancel = r.status === 'booked' && hoursUntil(r.date, r.start) > 0;
    return (
      <div key={r.id} className="bk-row card-surface">
        <div className="bk-row__main">
          <div className="bk-row__title">
            {r.roomName || 'Unknown room'} · {formatDay(r.date)}, {r.start} – {r.end}
            <StatusBadge status={r.status} />
          </div>
          <div className="small text-muted-custom">
            {r.purpose} · {r.people} people
            {showOwner && <> · booked by {r.userName || 'Unknown user'}</>}
          </div>
        </div>
        {canCancel && (
          <div className="bk-row__actions">
            <Button variant="outline-danger" size="sm" onClick={() => onCancel(r)}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    );
  });
}

export default ReservationsList;
