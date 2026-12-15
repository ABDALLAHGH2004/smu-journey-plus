// RoomsAdmin.jsx
// Admin: the list of rooms, with Add, Edit and Delete. Every module uses these rooms
// (reservations and exams), so the server refuses to delete a room where something is planned.
// Props:
//   onChange - called after a change (the hours of the rooms must follow)

import { useState } from 'react';
import { Button } from 'react-bootstrap';
import { PlusLg, PencilSquare, Trash, DoorOpen } from 'react-bootstrap-icons';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import EmptyState from '../../../../components/EmptyState';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getRooms, createRoom, updateRoom, deleteRoom } from '../../services/roomService';
import RoomFormModal from './RoomFormModal';

function RoomsAdmin({ onChange }) {
  const { showToast } = useNotifications();
  const { data: rooms, error, reload } = useLoad(getRooms);
  const [form, setForm] = useState(null); // null = closed, { room: null } = new room, { room } = edit
  const [toDelete, setToDelete] = useState(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!rooms) return <LoadingSpinner />;

  const refresh = () => {
    reload();
    onChange();
  };

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleSave = async (data) => {
    if (form.room) await updateRoom(form.room.id, data);
    else await createRoom(data);
    showToast(form.room ? 'Room updated.' : 'Room added.', 'success');
    setForm(null);
    refresh();
  };

  const handleDelete = async () => {
    await deleteRoom(toDelete.id);
    showToast(`${toDelete.name} deleted.`, 'success');
    refresh();
  };

  return (
    <>
      <div className="d-flex justify-content-end mb-3">
        <Button variant="primary" onClick={() => setForm({ room: null })}>
          <PlusLg className="me-1" /> Add a room
        </Button>
      </div>

      {rooms.length === 0 && <EmptyState icon={DoorOpen} title="No rooms yet" message="Add the first one." />}
      {rooms.map((room) => (
        <div key={room.id} className="bk-row card-surface">
          <div className="bk-row__main">
            <div className="bk-row__title">{room.name}</div>
            <div className="small text-muted-custom">
              {room.building} · {room.capacity} people
              {room.equipment.length > 0 && ` · ${room.equipment.join(', ')}`}
            </div>
          </div>
          <div className="bk-row__actions">
            <Button variant="outline-primary" size="sm" onClick={() => setForm({ room })}>
              <PencilSquare /> Edit
            </Button>
            <Button variant="outline-danger" size="sm" onClick={() => setToDelete(room)} aria-label={`Delete ${room.name}`}>
              <Trash />
            </Button>
          </div>
        </div>
      ))}

      {form && <RoomFormModal room={form.room} onSave={handleSave} onClose={() => setForm(null)} />}
      <ConfirmModal
        show={toDelete !== null}
        title="Delete room"
        message={toDelete && `Delete ${toDelete.name}? Nobody will be able to book it any more.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

export default RoomsAdmin;
