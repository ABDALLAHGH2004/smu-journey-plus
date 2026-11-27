// StudentOfficeHours.jsx
// Everything the student sees on /office-hours: "Book" tab (professors -> slots -> form)
// and "My bookings" tab.

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getUsersByRole } from '../../../../services/userService';
import { getCoursesByStudent } from '../../../../services/courseService';
import {
  getAllAvailability,
  getStudentBookings,
  bookSlot,
  cancelBooking,
  isUpcoming,
} from '../../services/bookingService';
import { formatDay } from '../../utils/dates';
import ProfessorList from './ProfessorList';
import ProfessorSlots from './ProfessorSlots';
import BookSlotModal from './BookSlotModal';
import MyBookingsList from './MyBookingsList';

function StudentOfficeHours() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [professors, setProfessors] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [courses, setCourses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState('book');
  const [selectedProfessor, setSelectedProfessor] = useState(null);
  const [slotToBook, setSlotToBook] = useState(null);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0); // +1 = reload the free slots

  // Load everything once, in parallel.
  useEffect(() => {
    Promise.all([
      getUsersByRole('professor'),
      getAllAvailability(),
      getCoursesByStudent(user.id),
      getStudentBookings(user.id),
    ]).then(([profs, avail, myCourses, myBookings]) => {
      setProfessors(profs);
      setAvailability(avail);
      setCourses(myCourses);
      setBookings(myBookings);
      setLoading(false);
    });
  }, [user.id]);

  const reloadBookings = useCallback(async () => {
    setBookings(await getStudentBookings(user.id));
  }, [user.id]);

  // Add to each professor: their office and the codes of MY courses they teach.
  const professorsWithInfo = useMemo(
    () =>
      professors.map((p) => ({
        ...p,
        office: availability.find((a) => a.professorId === p.id)?.office || '',
        myCourses: courses.filter((c) => c.professorId === p.id).map((c) => c.code),
      })),
    [professors, availability, courses]
  );

  // Called by BookSlotModal. The SERVICE checks the rules and throws if one is broken.
  const handleBook = async (form) => {
    const professor = selectedProfessor;
    try {
      const booking = await bookSlot({
        studentId: user.id,
        professorId: professor.id,
        date: slotToBook.date,
        start: slotToBook.start,
        ...form,
      });
      // Saved notification for the professor (they see it in their bell).
      notify(
        professor.id,
        'New booking',
        `${user.firstName} ${user.lastName} booked ${formatDay(booking.date)} at ${booking.start} (${booking.course}).`
      );
      showToast(`Booked: ${formatDay(booking.date)} at ${booking.start}.`, 'success');
      setSlotToBook(null);
      reloadBookings();
    } finally {
      // In both cases (success or error) reload the slots: the list may be out of date.
      setRefreshKey((k) => k + 1);
    }
  };

  const handleCancel = async () => {
    const booking = bookingToCancel;
    try {
      await cancelBooking(booking.id, user);
      notify(
        booking.professorId,
        'Meeting cancelled',
        `${user.firstName} ${user.lastName} cancelled the meeting of ${formatDay(booking.date)} at ${booking.start}.`
      );
      showToast('Meeting cancelled.', 'success');
      reloadBookings();
      setRefreshKey((k) => k + 1);
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  if (loading) return <LoadingSpinner />;

  const upcomingCount = bookings.filter(isUpcoming).length;

  return (
    <>
      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="book" title="Book">
          {selectedProfessor ? (
            <ProfessorSlots
              professor={selectedProfessor}
              refreshKey={refreshKey}
              onBook={setSlotToBook}
              onBack={() => setSelectedProfessor(null)}
            />
          ) : (
            <ProfessorList professors={professorsWithInfo} onSelect={setSelectedProfessor} />
          )}
        </Tab>
        <Tab eventKey="mine" title={`My bookings (${upcomingCount})`}>
          <MyBookingsList bookings={bookings} professors={professors} onCancel={setBookingToCancel} />
        </Tab>
      </Tabs>

      {slotToBook && (
        <BookSlotModal
          professor={selectedProfessor}
          slot={slotToBook}
          courses={courses}
          onBook={handleBook}
          onClose={() => setSlotToBook(null)}
        />
      )}

      <ConfirmModal
        show={bookingToCancel !== null}
        title="Cancel meeting"
        message={
          bookingToCancel &&
          `Cancel your meeting of ${formatDay(bookingToCancel.date)} at ${bookingToCancel.start}? The professor will be notified.`
        }
        confirmText="Yes, cancel"
        cancelText="Keep it"
        variant="danger"
        onConfirm={handleCancel}
        onClose={() => setBookingToCancel(null)}
      />
    </>
  );
}

export default StudentOfficeHours;
