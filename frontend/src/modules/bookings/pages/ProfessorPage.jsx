// ProfessorPage.jsx  (Module 2 – Bookings, /professors/:id)
// One professor: department, office, email, courses, and their free office hours for the next
// 2 weeks. Only a student can book a slot; the other roles just read.

import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import { CalendarX, Envelope } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import BackLink from '../../../components/BackLink';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import EmptyState from '../../../components/EmptyState';
import { getProfessor, getFreeSlots, getProgramCourses, bookSlot, RULES } from '../services/bookingService';
import { formatDay } from '../../../utils/dates';
import BookSlotModal from '../components/student/BookSlotModal';
import '../bookings.css';

function ProfessorPage() {
  const { id } = useParams(); // the ":id" of the address /professors/:id
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const isStudent = user.role === 'student';
  const [slotToBook, setSlotToBook] = useState(null); // { date, start, end }

  // The 3 lists at the same time. Only a student needs the courses (for the booking form).
  const load = useCallback(async () => {
    const [professor, days, courses] = await Promise.all([
      getProfessor(id),
      getFreeSlots(id),
      isStudent ? getProgramCourses() : [],
    ]);
    return { professor, days, courses };
  }, [id, isStudent]);
  const { data, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;

  const { professor, days, courses } = data;
  const name = `${professor.firstName} ${professor.lastName}`;

  // Called by BookSlotModal. The SERVER checks the rules (slot still free, 2 hours before,
  // max 2 meetings) and notifies the professor. If it refuses, the form shows its message.
  const handleBook = async (form) => {
    try {
      const booking = await bookSlot({
        professorId: professor.id,
        date: slotToBook.date,
        start: slotToBook.start,
        ...form,
      });
      showToast(`Booked: ${formatDay(booking.date)} at ${booking.start}.`, 'success');
      setSlotToBook(null);
    } finally {
      reload(); // success or error: the list of free slots may have changed
    }
  };

  return (
    <>
      {/* Only students have the list of professors */}
      {isStudent && <BackLink to="/office-hours">All professors</BackLink>}
      <PageHeader title={name} subtitle={professor.department} />

      <Row className="g-3">
        <Col lg={4}>
          <section className="card-surface">
            <h2 className="details-title">Contact and courses</h2>
            <dl className="details-list">
              <dt>Office</dt>
              <dd>{professor.office || 'Not given yet'}</dd>
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${professor.email}`}>
                  <Envelope className="me-1" aria-hidden="true" />
                  {professor.email}
                </a>
              </dd>
              <dt>Courses</dt>
              <dd>
                {professor.courses.length === 0 && 'None this semester'}
                {professor.courses.map((course) => (
                  <div key={course.id}>
                    {course.code} – {course.name}
                  </div>
                ))}
              </dd>
            </dl>
          </section>
        </Col>

        <Col lg={8}>
          <h2 className="details-title mb-1">Free office hours</h2>
          <p className="text-muted-custom small">
            15-minute slots for the next {RULES.DAYS_AHEAD} days. Bookings close {RULES.MIN_HOURS_BEFORE} hours before.
            {!isStudent && ' Only students can book.'}
          </p>

          {days.length === 0 && (
            <EmptyState icon={CalendarX} title="No free slots" message="No free office hours in the next 2 weeks." />
          )}
          {days.map((day) => (
            <div key={day.date} className="bk-day card-surface">
              <h3 className="bk-day__title">{formatDay(day.date)}</h3>
              <div className="bk-slots">
                {day.slots.map((slot) => (
                  <Button
                    key={slot.start}
                    variant="outline-primary"
                    size="sm"
                    disabled={!isStudent}
                    onClick={() => setSlotToBook({ date: day.date, ...slot })}
                  >
                    {slot.start}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </Col>
      </Row>

      {slotToBook && (
        <BookSlotModal
          professor={professor}
          slot={slotToBook}
          courses={courses}
          onBook={handleBook}
          onClose={() => setSlotToBook(null)}
        />
      )}
    </>
  );
}

export default ProfessorPage;
