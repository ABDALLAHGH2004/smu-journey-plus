// ExamPage.jsx  (Module 4 – Exams, /exams/:id)
// One exam: date, time, room, professor.
//   student:   their seat and the countdown
//   professor: the seat list (only for their own courses)
//   admin:     the seat list, "Auto-assign seats", "Edit" and "Delete"
// The bell links here, so "your seat is 05" opens the exact exam.

import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { Magic, PencilSquare, Trash } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import BackLink from '../../../components/BackLink';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import ConfirmModal from '../../../components/ConfirmModal';
import ActionButton from '../../../components/ActionButton';
import {
  getExam,
  getExamSeats,
  assignSeats,
  updateExam,
  deleteExam,
  isUpcomingExam,
  examStart,
} from '../services/progressService';
import { formatLongDay, hoursUntil } from '../../../utils/dates';
import Countdown from '../components/Countdown';
import ExamTypeBadge from '../components/exams/ExamTypeBadge';
import SeatList from '../components/exams/SeatList';
import ExamFormModal from '../components/exams/ExamFormModal';
import '../progress.css';

function ExamPage() {
  const { id } = useParams(); // the ":id" of the address /exams/:id
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const isStudent = user.role === 'student';
  const isAdmin = user.role === 'admin';

  const [dialog, setDialog] = useState(''); // 'edit', 'delete' or '' (none)

  // A student only gets their own seat (in the exam); the others get the whole seat list.
  const load = useCallback(async () => {
    const [exam, seats] = await Promise.all([getExam(id), isStudent ? [] : getExamSeats(id)]);
    return { exam, seats };
  }, [id, isStudent]);
  const { data, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;

  const { exam, seats } = data;
  const upcoming = isUpcomingExam(exam);
  const started = hoursUntil(exam.date, exam.start) <= 0; // then the plan can't change any more

  // Every enrolled student gets a seat; the server notifies each one.
  // Called by an ActionButton (spinner, and a toast if the server refuses).
  const handleAutoSeats = async () => {
    const assigned = await assignSeats(exam.id);
    showToast(`${assigned} seat(s) assigned. The students were notified.`, 'success');
    reload();
  };

  // Called by ExamFormModal. If the server refuses (room taken...), the form shows its message.
  const handleEdit = async (changes) => {
    await updateExam(exam.id, changes);
    showToast('Exam updated.', 'success');
    setDialog('');
    reload();
  };

  // If the server refuses, the dialog shows its message.
  const handleDelete = async () => {
    await deleteExam(exam.id);
    showToast(upcoming ? 'Exam deleted. The seated students were notified.' : 'Exam deleted.', 'success');
    navigate('/exams', { replace: true }); // this page no longer exists
  };

  return (
    <>
      <BackLink to="/exams">All exams</BackLink>
      <PageHeader
        title={`${exam.courseCode} – ${exam.courseName}`}
        subtitle={`${formatLongDay(exam.date)}, ${exam.start}–${exam.end}`}
        actions={
          isAdmin && (
            <>
              {!started && (
                <>
                  <ActionButton variant="primary" icon={<Magic />} onClick={handleAutoSeats}>
                    Auto-assign seats
                  </ActionButton>
                  <Button variant="outline-primary" onClick={() => setDialog('edit')}>
                    <PencilSquare /> Edit
                  </Button>
                </>
              )}
              <Button variant="outline-danger" onClick={() => setDialog('delete')}>
                <Trash /> Delete
              </Button>
            </>
          )
        }
      />

      <section className="pg-panel card-surface">
        <div className="details-pills">
          <ExamTypeBadge type={exam.type} />
          {!upcoming && <span className="pg-small">Done</span>}
        </div>
        <dl className="details-list">
          <dt>Room</dt>
          <dd>{exam.room}</dd>
          {isStudent && (
            <>
              <dt>Your seat</dt>
              <dd className="fw-semibold">{exam.seat}</dd>
            </>
          )}
          {!isStudent && (
            <>
              <dt>Students</dt>
              <dd>{exam.studentCount}</dd>
            </>
          )}
          <dt>Professor</dt>
          <dd>{exam.professor || 'Not assigned yet'}</dd>
        </dl>
        {isStudent && upcoming && <Countdown target={examStart(exam)} />}
      </section>

      {!isStudent && <SeatList exam={exam} seats={seats} />}

      {dialog === 'edit' && <ExamFormModal exam={exam} onSave={handleEdit} onClose={() => setDialog('')} />}
      <ConfirmModal
        show={dialog === 'delete'}
        title="Delete exam"
        message={`Delete the ${exam.courseCode} exam? Its seats are deleted${upcoming ? ' and the students notified' : ''}.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDialog('')}
      />
    </>
  );
}

export default ExamPage;
