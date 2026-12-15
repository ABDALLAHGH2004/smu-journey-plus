// ReservationsList.jsx
// A list of room reservations with their buttons:
//   not started yet:       Edit (only the person who booked) and Cancel
//   cancelled or finished: Delete
// Used for "My reservations" and, for the admin, "All reservations".
// Props:
//   reservations - list to show (the server sends the room name, and for the admin who booked)
//   showOwner    - true to show who booked (admin view)
//   userId       - the logged-in user (only the owner can edit)
//   onEdit, onCancel, onDelete - called with the reservation

import { Button } from 'react-bootstrap';
import { DoorOpen, PencilSquare, Trash } from 'react-bootstrap-icons';
import StatusBadge from '../../../../components/StatusBadge';
import EmptyState from '../../../../components/EmptyState';
import { formatDay, hoursUntil } from '../../../../utils/dates';

function ReservationsList({ reservations, showOwner = false, userId, onEdit, onCancel, onDelete }) {
  if (reservations.length === 0) {
    return <EmptyState icon={DoorOpen} title="No reservations" />;
  }

  return reservations.map((r) => {
    const canChange = r.status === 'booked' && hoursUntil(r.date, r.start) > 0;
    const isClosed = r.status === 'cancelled' || hoursUntil(r.date, r.end) <= 0;
    return (
      <div key={r.id} className="bk-row card-surface">
        <div className="bk-row__main">
          <div className="bk-row__title">
            {r.roomName} · {formatDay(r.date)}, {r.start} – {r.end}
            <StatusBadge status={r.status} />
          </div>
          <div className="small text-muted-custom">
            {r.purpose} · {r.people} people
            {showOwner && <> · booked by {r.userName || 'Unknown user'}</>}
          </div>
        </div>
        {canChange && (
          <div className="bk-row__actions">
            {r.userId === userId && (
              <Button variant="outline-primary" size="sm" onClick={() => onEdit(r)}>
                <PencilSquare /> Edit
              </Button>
            )}
            <Button variant="outline-danger" size="sm" onClick={() => onCancel(r)}>
              Cancel
            </Button>
          </div>
        )}
        {isClosed && (
          <div className="bk-row__actions">
            <Button variant="outline-danger" size="sm" onClick={() => onDelete(r)} aria-label="Delete this reservation">
              <Trash />
            </Button>
          </div>
        )}
      </div>
    );
  });
}

export default ReservationsList;
