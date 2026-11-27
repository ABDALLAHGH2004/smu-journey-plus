// ProfessorOfficeHours.jsx
// Everything the professor sees on /office-hours: "My meetings", "Weekly hours", "Days off".

import { useState, useEffect, useCallback } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import { getUsersByRole } from '../../../../services/userService';
import {
  getAvailability,
  getProfessorBookings,
  saveWeeklyHours,
  addException,
  removeException,
  cancelBooking,
  setMeetingStatus,
} from '../../services/bookingService';
import { formatDay } from '../../utils/dates';
import MeetingsList from './MeetingsList';
import WeeklyHoursForm from './WeeklyHoursForm';
import ExceptionsManager from './ExceptionsManager';
import CancelReasonModal from './CancelReasonModal';

function ProfessorOfficeHours() {
  const { user } = useAuth();
  const { showToast, notify } = useNotifications();

  const [availability, setAvailability] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [students, setStudents] = useState([]);
  const [tab, setTab] = useState('meetings');
  const [meetingToCancel, setMeetingToCancel] = useState(null);

  useEffect(() => {
    Promise.all([getAvailability(user.id), getProfessorBookings(user.id), getUsersByRole('student')]).then(
      ([avail, myMeetings, studentList]) => {
        setAvailability(avail);
        setMeetings(myMeetings);
        setStudents(studentList);
      }
    );
  }, [user.id]);

  const reload = useCallback(async () => {
    const [avail, myMeetings] = await Promise.all([getAvailability(user.id), getProfessorBookings(user.id)]);
    setAvailability(avail);
    setMeetings(myMeetings);
  }, [user.id]);

  const professorName = `${user.firstName} ${user.lastName}`;

  // ---------- Meetings ----------
  const handleStatus = async (meeting, status) => {
    try {
      await setMeetingStatus(meeting.id, status);
      showToast(status === 'done' ? 'Marked as done.' : 'Marked as no-show.', 'success');
      reload();
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  // Called by CancelReasonModal (errors are shown in the modal).
  const handleCancel = async (reason) => {
    const meeting = meetingToCancel;
    await cancelBooking(meeting.id, user, reason);
    notify(
      meeting.studentId,
      'Meeting cancelled',
      `${professorName} cancelled your meeting of ${formatDay(meeting.date)} at ${meeting.start}. Reason: ${reason.trim()}`
    );
    showToast('Meeting cancelled. The student was notified.', 'success');
    setMeetingToCancel(null);
    reload();
  };

  // ---------- Weekly hours ----------
  const handleSaveHours = async (office, rows) => {
    await saveWeeklyHours(user.id, office, rows);
    showToast('Office hours saved.', 'success');
    reload();
  };

  // ---------- Days off ----------
  const handleAddException = async (date, reason) => {
    const cancelled = await addException(user.id, date, reason);
    // Tell every student whose meeting was cancelled.
    cancelled.forEach((meeting) => {
      notify(
        meeting.studentId,
        'Meeting cancelled',
        `${professorName} is not available on ${formatDay(meeting.date)}. Your meeting at ${meeting.start} was cancelled.${
          reason.trim() ? ' Reason: ' + reason.trim() : ''
        }`
      );
    });
    showToast(
      cancelled.length > 0
        ? `Day off added. ${cancelled.length} meeting(s) cancelled and the students notified.`
        : 'Day off added.',
      cancelled.length > 0 ? 'warning' : 'success'
    );
    reload();
  };

  const handleRemoveException = async (date) => {
    await removeException(user.id, date);
    showToast('Day off removed.', 'success');
    reload();
  };

  if (availability === null) return <LoadingSpinner />;

  return (
    <>
      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="meetings" title="My meetings">
          <MeetingsList meetings={meetings} students={students} onStatus={handleStatus} onCancel={setMeetingToCancel} />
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
