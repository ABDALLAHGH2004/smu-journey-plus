// StudentOfficeHours.jsx
// Everything the student sees on /office-hours: the "Book" tab (the professors; a card opens
// /professors/:id with the free slots) and the "My bookings" tab.

import { useState, useMemo } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import ConfirmModal from '../../../../components/ConfirmModal';
import { getProfessors } from '../../../../services/userService';
import {
  getProgramCourses,
  getStudentBookings,
  updateBooking,
  cancelBooking,
  deleteBooking,
  isUpcoming,
} from '../../services/bookingService';
import { formatDay } from '../../../../utils/dates';
import ProfessorList from './ProfessorList';
import MyBookingsList from './MyBookingsList';
import BookSlotModal from './BookSlotModal';

// The 3 lists of the page, loaded at the same time.
async function loadOfficeHours() {
  const [professors, courses, bookings] = await Promise.all([
    getProfessors(),
    getProgramCourses(),
    getStudentBookings(),
  ]);
  return { professors, courses, bookings };
}

const NOTHING = { professors: [], courses: [], bookings: [] }; // while loading

function StudentOfficeHours() {
  const { showToast } = useNotifications();
  const { data, error, reload } = useLoad(loadOfficeHours);
  const { professors, courses, bookings } = data || NOTHING;

  const [tab, setTab] = useState('book');
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [bookingToEdit, setBookingToEdit] = useState(null);
  const [bookingToDelete, setBookingToDelete] = useState(null);

  // Add to each professor the codes of the program courses they teach.
  // (Their office already comes from the API.)
  const professorsWithCourses = useMemo(
    () =>
      professors.map((p) => ({
        ...p,
        myCourses: courses.filter((c) => c.professorId === p.id).map((c) => c.code),
      })),
    [professors, courses]
  );

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleEdit = async (changes) => {
    await updateBooking(bookingToEdit.id, changes);
    showToast('Meeting updated.', 'success');
    setBookingToEdit(null);
    reload();
  };

  const handleDelete = async () => {
    await deleteBooking(bookingToDelete.id);
    showToast('Meeting deleted.', 'success');
    reload();
  };

  const handleCancel = async () => {
    await cancelBooking(bookingToCancel.id); // the server notifies the professor
    showToast('Meeting cancelled.', 'success');
    reload();
  };

  const upcomingCount = bookings.filter(isUpcoming).length;

  return (
    <>
      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="book" title="Book">
          <ProfessorList professors={professorsWithCourses} />
        </Tab>
        <Tab eventKey="mine" title={`My bookings (${upcomingCount})`}>
          <MyBookingsList
            bookings={bookings}
            onEdit={setBookingToEdit}
            onCancel={setBookingToCancel}
            onDelete={setBookingToDelete}
          />
        </Tab>
      </Tabs>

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
      <ConfirmModal
        show={bookingToDelete !== null}
        title="Delete meeting"
        message={bookingToDelete && `Delete the meeting of ${formatDay(bookingToDelete.date)} from the history? The professor will no longer see it either.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setBookingToDelete(null)}
      />
      {bookingToEdit && (
        <BookSlotModal
          professor={professors.find((p) => p.id === bookingToEdit.professorId)}
          slot={bookingToEdit}
          courses={courses}
          booking={bookingToEdit}
          onBook={handleEdit}
          onClose={() => setBookingToEdit(null)}
        />
      )}
    </>
  );
}

export default StudentOfficeHours;
