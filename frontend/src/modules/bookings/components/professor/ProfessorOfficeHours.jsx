// ProfessorOfficeHours.jsx
// Everything the professor sees on /office-hours: "My meetings", "Weekly hours", "Days off".
// The server always works on the LOGGED-IN professor, and notifies the students itself.

import { useState } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useNotifications } from '../../../../context/NotificationContext';
import { useLoad } from '../../../../hooks/useLoad';
import { formatDay } from '../../../../utils/dates';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import ConfirmModal from '../../../../components/ConfirmModal';
import {
  getAvailability,
  getProfessorBookings,
  saveWeeklyHours,
  addException,
  removeException,
  cancelBooking,
  setMeetingStatus,
  deleteBooking,
} from '../../services/bookingService';
import MeetingsList from './MeetingsList';
import WeeklyHoursForm from './WeeklyHoursForm';
import ExceptionsManager from './ExceptionsManager';
import CancelReasonModal from './CancelReasonModal';

// My hours and my meetings (each with the student's name), at the same time.
async function loadOfficeHours() {
  const [availability, meetings] = await Promise.all([getAvailability(), getProfessorBookings()]);
  return { availability, meetings };
}

function ProfessorOfficeHours() {
  const { showToast } = useNotifications();

  const { data, error, reload } = useLoad(loadOfficeHours);
  const [tab, setTab] = useState('meetings');
  const [meetingToCancel, setMeetingToCancel] = useState(null);
  const [meetingToDelete, setMeetingToDelete] = useState(null);

  // ---------- Meetings ----------
  // Called by an ActionButton (spinner, and a toast if the server refuses).
  const handleStatus = async (meeting, status) => {
    await setMeetingStatus(meeting.id, status);
    showToast(status === 'done' ? 'Marked as done.' : 'Marked as no-show.', 'success');
    reload();
  };

  const handleDelete = async () => {
    await deleteBooking(meetingToDelete.id);
    showToast('Meeting deleted.', 'success');
    reload();
  };

  // Called by CancelReasonModal (errors are shown in the modal).
  const handleCancel = async (reason) => {
    const meeting = meetingToCancel;
    await cancelBooking(meeting.id, reason); // the server notifies the student
    showToast('Meeting cancelled. The student was notified.', 'success');
    setMeetingToCancel(null);
    reload();
  };

  // ---------- Weekly hours ----------
  const handleSaveHours = async (office, rows) => {
    await saveWeeklyHours(office, rows);
    showToast('Office hours saved.', 'success');
    reload();
  };

  // ---------- Days off ----------
  const handleAddException = async (date, reason) => {
    // The server cancels that day's meetings, notifies the students and tells us how many.
    const cancelledCount = await addException(date, reason);
    showToast(
      cancelledCount > 0
        ? `Day off added. ${cancelledCount} meeting(s) cancelled and the students notified.`
        : 'Day off added.',
      cancelledCount > 0 ? 'warning' : 'success'
    );
    reload();
  };

  const handleRemoveException = async (date) => {
    await removeException(date);
    showToast('Day off removed.', 'success');
    reload();
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;
  const { availability, meetings } = data;

  return (
    <>
      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="meetings" title="My meetings">
          <MeetingsList
            meetings={meetings}
            onStatus={handleStatus}
            onCancel={setMeetingToCancel}
            onDelete={setMeetingToDelete}
          />
        </Tab>
        <Tab eventKey="hours" title="Weekly hours">
          <WeeklyHoursForm availability={availability} onSave={handleSaveHours} />
        </Tab>
        <Tab eventKey="daysoff" title="Days off">
          <ExceptionsManager
            exceptions={availability.exceptions}
            onAdd={handleAddException}
            onRemove={handleRemoveException}
          />
        </Tab>
      </Tabs>

      <ConfirmModal
        show={meetingToDelete !== null}
        title="Delete meeting"
        message={
          meetingToDelete &&
          `Delete the meeting of ${formatDay(meetingToDelete.date)} with ${meetingToDelete.studentName || 'this student'} from the history? The student will no longer see it either.`
        }
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setMeetingToDelete(null)}
      />
      {meetingToCancel && (
        <CancelReasonModal
          meeting={meetingToCancel}
          onConfirm={handleCancel}
          onClose={() => setMeetingToCancel(null)}
        />
      )}
    </>
  );
}

export default ProfessorOfficeHours;
