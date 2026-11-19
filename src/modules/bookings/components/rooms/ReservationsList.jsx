// ReservationsList.jsx
// A list of room reservations with a Cancel button.
// Used for "My reservations" and, for the admin, "All reservations".
// Props:
//   reservations - list to show
//   rooms        - all rooms (to show names)
//   users        - all users (only needed when showOwner is true)
//   showOwner    - true to show who booked (admin view)
//   onCancel     - onCancel(reservation)

import { Button } from 'react-bootstrap';
import { DoorOpen } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import { formatDay, hoursUntil } from '../../utils/dates';

function ReservationsList({ reservations, rooms, users = [], showOwner = false, onCancel }) {
  if (reservations.length === 0) {
    return <EmptyState icon={DoorOpen} title="No reservations" />;
  }

  const roomName = (id) => rooms.find((r) => r.id === id)?.name || 'Unknown room';
  const ownerName = (id) => {
    const u = users.find((user) => user.id === id);
    return u ? `${u.firstName} ${u.lastName}` : 'Unknown user';
  };

  return reservations.map((r) => {
    const canCancel = r.status === 'booked' && hoursUntil(r.date, r.start) > 0;
    return (
      <div key={r.id} className="bk-row card-surface">
        <div className="bk-row__main">
          <div className="bk-row__title">
            {roomName(r.roomId)} · {formatDay(r.date)}, {r.start} – {r.end}
            <StatusBadge status={r.status} />
          </div>
          <div className="small text-muted-custom">
            {r.purpose} · {r.people} people
            {showOwner && <> · booked by {ownerName(r.userId)}</>}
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
