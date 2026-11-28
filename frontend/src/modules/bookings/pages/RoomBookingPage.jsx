// RoomBookingPage.jsx  (Module 2 – Bookings: rooms, all roles)
// Tabs: "Book a room" (type filter + date + hours of each room), "My reservations",
// and for the admin "All reservations" (can cancel any; the SERVER notifies the user).
// Note: Study Boxes are not here, they are already in the SMU Journey app.

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Tabs, Tab, Form, Row, Col } from 'react-bootstrap';
import { InfoCircle } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import PageHeader from '../../../components/PageHeader';
import LoadingSpinner from '../../../components/LoadingSpinner';
import EmptyState from '../../../components/EmptyState';
import ConfirmModal from '../../../components/ConfirmModal';
import {
  ROOM_TYPES,
  getRoomSchedule,
  bookRoom,
  cancelReservation,
  getMyReservations,
  getAllReservations,
  firstBookableDay,
  defaultBookingDay,
} from '../services/roomService';
import { todayString, formatDay } from '../utils/dates';
import RoomCard from '../components/rooms/RoomCard';
import BookRoomModal from '../components/rooms/BookRoomModal';
import ReservationsList from '../components/rooms/ReservationsList';
import '../bookings.css';
import FilterField from '../../../components/FilterField';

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
  const [schedule, setSchedule] = useState([]); // rooms with their hours on "date"
  const [loading, setLoading] = useState(true);

  const [myReservations, setMyReservations] = useState([]);
  const [allReservations, setAllReservations] = useState([]);

  const [toBook, setToBook] = useState(null); // { room, hour }
  const [toCancel, setToCancel] = useState(null);

  // Load the schedule every time the date changes.
  useEffect(() => {
    getRoomSchedule(date).then((list) => {
      setSchedule(list);
      setLoading(false);
    });
  }, [date]);

  // Load the lists once (again if another user logs in: user.id).
  useEffect(() => {
    getMyReservations().then(setMyReservations);
    if (isAdmin) {
      getAllReservations().then(setAllReservations);
    }
  }, [user.id, isAdmin]);

  // Reload everything after a booking or a cancellation.
  const reload = useCallback(async () => {
    setSchedule(await getRoomSchedule(date));
    setMyReservations(await getMyReservations());
    if (isAdmin) setAllReservations(await getAllReservations());
  }, [date, isAdmin]);

  const handleDateChange = (value) => {
    if (!value) return; // the user cleared the field
    setLoading(true);
    setDate(value);
  };

  // Rooms of the chosen type (useMemo: only recomputed when the schedule or the type changes).
  const visibleRooms = useMemo(
    () => schedule.filter((room) => !type || room.type === type),
    [schedule, type]
  );

  // Called by BookRoomModal. The service checks capacity and double booking.
  const handleBook = async ({ purpose, people }) => {
    const { room, hour } = toBook;
    try {
      await bookRoom({ roomId: room.id, date, start: hour.start, purpose, people });
      showToast(`${room.name} booked: ${formatDay(date)} at ${hour.start}.`, 'success');
      setToBook(null);
    } finally {
      reload(); // success or error: show the latest state
    }
  };

  const handleCancel = async () => {
    const reservation = toCancel;
    try {
      // An admin cancelling someone else's reservation: the SERVER notifies that user.
      await cancelReservation(reservation.id);
      showToast('Reservation cancelled.', 'success');
      reload();
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  const upcomingMine = myReservations.filter((r) => r.status === 'booked' && r.date >= todayString()).length;

  return (
    <>
      <PageHeader title="Room booking" subtitle="Labs, club meeting rooms and amphitheaters. Open 08:00–18:00." />

      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="book" title="Book a room">
          <div className="bk-toolbar card-surface">
            <FilterField label="Room type" htmlFor="bk-room-type" className="bk-toolbar__grow">
              <Form.Select
                value={type}
                onChange={(e) => setType(e.target.value)}
                id="bk-room-type"
              >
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
                onChange={(e) => handleDateChange(e.target.value)}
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

          {loading && <LoadingSpinner />}
          {!loading && visibleRooms.length === 0 && <EmptyState title="No rooms of this type" />}
          {!loading && (
            <Row xs={1} xl={2} className="g-3">
              {visibleRooms.map((room) => (
                <Col key={room.id}>
                  <RoomCard room={room} userId={user.id} onBook={(r, hour) => setToBook({ room: r, hour })} />
                </Col>
              ))}
            </Row>
          )}
        </Tab>

        <Tab eventKey="mine" title={`My reservations (${upcomingMine})`}>
          <ReservationsList reservations={myReservations} onCancel={setToCancel} />
        </Tab>

        {isAdmin && (
          <Tab eventKey="all" title="All reservations">
            <ReservationsList reservations={allReservations} showOwner onCancel={setToCancel} />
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

export default RoomBookingPage;
