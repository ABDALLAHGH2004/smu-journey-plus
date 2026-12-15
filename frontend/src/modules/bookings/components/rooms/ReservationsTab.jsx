// ReservationsTab.jsx
// One page of room reservations + the "Cancel" dialog. Used for "My reservations" and, for the
// admin, "All reservations" (the SERVER notifies the user when an admin cancels).
// Props:
//   list      - what useLoad() returned: { data: { items, page, pages, total }, error, reload }
//   onPage    - onPage(newPage)
//   showOwner - true to show who booked (admin view)
//   onChange  - called after a cancellation (the free hours of the rooms must follow)

import { useState } from 'react';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import ConfirmModal from '../../../../components/ConfirmModal';
import PageNav from '../../../../components/PageNav';
import { cancelReservation } from '../../services/roomService';
import { formatDay } from '../../utils/dates';
import ReservationsList from './ReservationsList';

function ReservationsTab({ list, onPage, showOwner = false, onChange }) {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [toCancel, setToCancel] = useState(null);

  if (list.error) return <ErrorState error={list.error} onRetry={list.reload} />;
  if (!list.data) return <LoadingSpinner />;

  // If the server refuses, the dialog shows its message.
  const handleCancel = async () => {
    await cancelReservation(toCancel.id);
    showToast('Reservation cancelled.', 'success');
    onChange();
  };

  return (
    <>
      <ReservationsList reservations={list.data.items} showOwner={showOwner} onCancel={setToCancel} />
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
    </>
  );
}

export default ReservationsTab;
