// RoomBookingPage.jsx  (Module 2 – Bookings: rooms, all roles)
// Tabs: "Book a room" (type filter + date + hours of each room), "My reservations",
// and for the admin "All reservations" (can cancel any) and "Manage rooms" (add, edit, delete).
// Note: Study Boxes are not here, they are already in the SMU Journey app.

import { useState, useMemo, useCallback } from 'react';
import { Tabs, Tab, Form, Row, Col } from 'react-bootstrap';
import { InfoCircle } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import FilterField from '../../../components/FilterField';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import EmptyState from '../../../components/EmptyState';
import {
  ROOM_TYPES,
  getRoomSchedule,
  bookRoom,
  getMyReservations,
  getAllReservations,
  firstBookableDay,
  defaultBookingDay,
} from '../services/roomService';
import { formatDay } from '../../../utils/dates';
import RoomCard from '../components/rooms/RoomCard';
import BookRoomModal from '../components/rooms/BookRoomModal';
import ReservationsTab from '../components/rooms/ReservationsTab';
import RoomsAdmin from '../components/rooms/RoomsAdmin';
import '../bookings.css';

function RoomBookingPage() {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const isAdmin = user.role === 'admin';

  // The day shown first: today, or the next weekday if today's hours are over / it's the weekend.
  // useState(function): the function only runs on the first render, not on every render.
  const [startDay] = useState(defaultBookingDay); // { date, note }

  const [tab, setTab] = useState('book');
  const [type, setType] = useState(''); // '' = all types
  const [date, setDate] = useState(startDay.date);
  const [minePage, setMinePage] = useState(1);
  const [allPage, setAllPage] = useState(1);
  const [toBook, setToBook] = useState(null); // { room, hour }

  // 3 independent lists: each one has its own spinner and its own "Try again".
  // The schedule: { date, rooms }. Its date tells us if it is the day asked for, or the previous one.
  const loadSchedule = useCallback(async () => ({ date, rooms: await getRoomSchedule(date) }), [date]);
  const schedule = useLoad(loadSchedule);
  const loadMine = useCallback(() => getMyReservations(minePage), [minePage]);
  const mine = useLoad(loadMine);
  // Only the admin may read everyone's reservations: the others don't ask the server.
  const loadAll = useCallback(async () => (isAdmin ? getAllReservations(allPage) : null), [isAdmin, allPage]);
  const all = useLoad(loadAll);

  // After a booking or a cancellation, everything may have changed.
  const reloadAll = () => {
    schedule.reload();
    mine.reload();
    all.reload();
  };

  const loadingDay = !schedule.data || schedule.data.date !== date;

  // Rooms of the chosen type (useMemo: only recomputed when the schedule or the type changes).
  const visibleRooms = useMemo(
    () => (schedule.data ? schedule.data.rooms.filter((room) => !type || room.type === type) : []),
    [schedule.data, type]
  );

  // Called by BookRoomModal. The server checks capacity and double booking.
  const handleBook = async ({ purpose, people }) => {
    const { room, hour } = toBook;
    try {
      await bookRoom({ roomId: room.id, date, start: hour.start, purpose, people });
      showToast(`${room.name} booked: ${formatDay(date)} at ${hour.start}.`, 'success');
      setToBook(null);
    } finally {
      reloadAll(); // success or error: show the latest state
    }
  };

  return (
    <>
      <PageHeader title="Room booking" subtitle="Labs, club meeting rooms and amphitheaters. Open 08:00–18:00." />

      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="book" title="Book a room">
          <div className="bk-toolbar card-surface">
            <FilterField label="Room type" htmlFor="bk-room-type" className="bk-toolbar__grow">
              <Form.Select value={type} onChange={(e) => setType(e.target.value)} id="bk-room-type">
                <option value="">All rooms</option>
                {ROOM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Form.Select>
            </FilterField>
            <FilterField label="Date" htmlFor="bk-date" className="bk-date-field">
              <Form.Control
                type="date"
                min={firstBookableDay()}
                value={date}
                // '' = the user cleared the field: keep the day
                onChange={(e) => e.target.value && setDate(e.target.value)}
                id="bk-date"
                className="bk-date"
              />
            </FilterField>
          </div>

          {/* Only while the user is still on the day we picked for them */}
          {startDay.note && date === startDay.date && (
            <p className="bk-note">
              <InfoCircle className="me-2" />
              {startDay.note}
            </p>
          )}

          {schedule.error && <ErrorState error={schedule.error} onRetry={schedule.reload} />}
          {!schedule.error && loadingDay && <LoadingSpinner />}
          {!schedule.error && !loadingDay && visibleRooms.length === 0 && <EmptyState title="No rooms of this type" />}
          {!schedule.error && !loadingDay && (
            <Row xs={1} xl={2} className="g-3">
              {visibleRooms.map((room) => (
                <Col key={room.id}>
                  <RoomCard room={room} userId={user.id} onBook={(r, hour) => setToBook({ room: r, hour })} />
                </Col>
              ))}
            </Row>
          )}
        </Tab>

        <Tab eventKey="mine" title={`My reservations${mine.data ? ` (${mine.data.upcoming})` : ''}`}>
          <ReservationsTab list={mine} onPage={setMinePage} onChange={reloadAll} />
        </Tab>

        {isAdmin && (
          <Tab eventKey="all" title="All reservations">
            <ReservationsTab list={all} onPage={setAllPage} showOwner onChange={reloadAll} />
          </Tab>
        )}
        {isAdmin && (
          <Tab eventKey="rooms" title="Manage rooms">
            <RoomsAdmin onChange={reloadAll} />
          </Tab>
        )}
      </Tabs>

      {toBook && (
        <BookRoomModal
          room={toBook.room}
          hour={toBook.hour}
          date={date}
          onBook={handleBook}
          onClose={() => setToBook(null)}
        />
      )}
    </>
  );
}

export default RoomBookingPage;
