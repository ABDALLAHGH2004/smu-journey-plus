// StudentOfficeHours.jsx
// Everything the student sees on /office-hours: "Book" tab (professors -> slots -> form)
// and "My bookings" tab. The rules are checked and the notifications sent by the SERVER.

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getUsersByRole } from '../../../../services/userService';
import {
  getProgramCourses,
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
  const { showToast } = useNotifications();

  const [professors, setProfessors] = useState([]);
  const [courses, setCourses] = useState([]); // the program's courses, with their professor
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState('book');
  const [selectedProfessor, setSelectedProfessor] = useState(null);
  const [slotToBook, setSlotToBook] = useState(null);
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0); // +1 = reload the free slots

  // Load everything once, in parallel.
  useEffect(() => {
    Promise.all([getUsersByRole('professor'), getProgramCourses(), getStudentBookings()]).then(
      ([profs, programCourses, myBookings]) => {
        setProfessors(profs);
        setCourses(programCourses);
        setBookings(myBookings);
        setLoading(false);
      }
    );
  }, [user.id]);

  const reloadBookings = useCallback(async () => {
    setBookings(await getStudentBookings());
  }, []);

  // Add to each professor the codes of the program courses they teach.
  // (Their office already comes from the API.)
  const professorsWithInfo = useMemo(
    () =>
      professors.map((p) => ({
        ...p,
        myCourses: courses.filter((c) => c.professorId === p.id).map((c) => c.code),
      })),
    [professors, courses]
  );

  // Called by BookSlotModal. The SERVER checks the rules and the service throws its message
  // if one is broken. The server also notifies the professor.
  const handleBook = async (form) => {
    const professor = selectedProfessor;
    try {
      const booking = await bookSlot({
        professorId: professor.id,
        date: slotToBook.date,
        start: slotToBook.start,
        ...form,
      });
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
      await cancelBooking(booking.id); // the server notifies the professor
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
