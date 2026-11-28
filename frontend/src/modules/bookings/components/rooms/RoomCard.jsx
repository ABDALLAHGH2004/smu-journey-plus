// RoomCard.jsx
// One room with its hours on the chosen date. Each hour is:
//   free  -> a button (click to book)
//   taken -> grey ("Yours" if the current user booked it)
//   past  -> disabled
// Props:
//   room   - { name, type, capacity, building, equipment, hours: [{ start, end, reservation, past }] }
//   userId - current user's id (to show "Yours")
//   onBook - onBook(room, hour)

import { People, Building } from 'react-bootstrap-icons';
import { ROOM_TYPES } from '../../services/roomService';

function RoomCard({ room, userId, onBook }) {
  const typeLabel = ROOM_TYPES.find((t) => t.value === room.type)?.label || room.type;
  const freeCount = room.hours.filter((h) => !h.reservation && !h.past).length;

  return (
    <div className="bk-room card-surface">
      <div className="bk-room__header">
        <div>
          <h2 className="bk-room__name">{room.name}</h2>
          <div className="small text-muted-custom d-flex flex-wrap gap-3">
            <span>
              <Building /> {room.building}
            </span>
            <span>
              <People /> {room.capacity} people
            </span>
            <span>{typeLabel}</span>
          </div>
        </div>
        <span className="small text-muted-custom">{freeCount} free</span>
      </div>

      <div className="small text-muted-custom mb-2">{room.equipment.join(' · ')}</div>

      <div className="bk-hours">
        {room.hours.map((hour) => {
          const isMine = hour.reservation && hour.reservation.userId === userId;
          if (hour.reservation) {
            return (
              <span key={hour.start} className={`bk-hour bk-hour--taken ${isMine ? 'bk-hour--mine' : ''}`}>
                {hour.start}
                <small>{isMine ? 'Yours' : 'Taken'}</small>
              </span>
            );
          }
          return (
            <button
              key={hour.start}
              type="button"
              className="bk-hour bk-hour--free"
              disabled={hour.past}
              onClick={() => onBook(room, hour)}
            >
              {hour.start}
              <small>{hour.past ? 'Past' : 'Free'}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default RoomCard;
