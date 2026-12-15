// ReservationsTab.jsx
// One page of room reservations + the Edit, Cancel and Delete dialogs. Used for "My reservations" and, for the
// admin, "All reservations" (the SERVER notifies the user when an admin cancels).
// Props:
//   list      - what useLoad() returned: { data: { items, page, pages, total }, error, reload }
//   onPage    - onPage(newPage)
//   showOwner - true to show who booked (admin view)
//   onChange  - called after a change (the free hours of the rooms must follow)

import { useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import ConfirmModal from '../../../../components/ConfirmModal';
import PageNav from '../../../../components/PageNav';
import { updateReservation, cancelReservation, deleteReservation } from '../../services/roomService';
import { formatDay } from '../../../../utils/dates';
import ReservationsList from './ReservationsList';
import BookRoomModal from './BookRoomModal';

function ReservationsTab({ list, onPage, showOwner = false, onChange }) {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [toCancel, setToCancel] = useState(null);
  const [toEdit, setToEdit] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  if (list.error) return <ErrorState error={list.error} onRetry={list.reload} />;
  if (!list.data) return <LoadingSpinner />;

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleEdit = async (changes) => {
    await updateReservation(toEdit.id, changes);
    showToast('Reservation updated.', 'success');
    setToEdit(null);
    onChange();
  };

  const handleDelete = async () => {
    await deleteReservation(toDelete.id);
    showToast('Reservation deleted.', 'success');
    onChange();
  };

  const handleCancel = async () => {
    await cancelReservation(toCancel.id);
    showToast('Reservation cancelled.', 'success');
    onChange();
  };

  return (
    <>
      <ReservationsList
        reservations={list.data.items}
        showOwner={showOwner}
        userId={user.id}
        onEdit={setToEdit}
        onCancel={setToCancel}
        onDelete={setToDelete}
      />
      <PageNav result={list.data} onChange={onPage} label="reservations" />

      <ConfirmModal
        show={toCancel !== null}
        title="Cancel reservation"
        message={
          toCancel &&
          `Cancel this reservation (${formatDay(toCancel.date)} at ${toCancel.start})?${
            toCancel.userId !== user.id ? ' The user will be notified.' : ''
          }`
        }
        confirmText="Yes, cancel"
        cancelText="Keep it"
        variant="danger"
        onConfirm={handleCancel}
        onClose={() => setToCancel(null)}
      />
      <ConfirmModal
        show={toDelete !== null}
        title="Delete reservation"
        message={toDelete && `Delete the reservation of ${formatDay(toDelete.date)} at ${toDelete.start} from the history?`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
      {toEdit && (
        <BookRoomModal
          room={{ name: toEdit.roomName, capacity: toEdit.roomCapacity }}
          hour={{ start: toEdit.start, end: toEdit.end }}
          date={toEdit.date}
          reservation={toEdit}
          onBook={handleEdit}
          onClose={() => setToEdit(null)}
        />
      )}
    </>
  );
}

export default ReservationsTab;
