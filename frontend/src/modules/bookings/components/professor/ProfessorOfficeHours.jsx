// ProfessorOfficeHours.jsx
// Everything the professor sees on /office-hours: "My meetings", "Weekly hours", "Days off".
// The server always works on the LOGGED-IN professor, and notifies the students itself.

import { useState, useEffect, useCallback } from 'react';
import { Tabs, Tab } from 'react-bootstrap';
import { useAuth } from '../../../../context/AuthContext';
import { useNotifications } from '../../../../context/NotificationContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import {
  getAvailability,
  getProfessorBookings,
  saveWeeklyHours,
  addException,
  removeException,
  cancelBooking,
  setMeetingStatus,
} from '../../services/bookingService';
import MeetingsList from './MeetingsList';
import WeeklyHoursForm from './WeeklyHoursForm';
import ExceptionsManager from './ExceptionsManager';
import CancelReasonModal from './CancelReasonModal';

function ProfessorOfficeHours() {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [availability, setAvailability] = useState(null);
  const [meetings, setMeetings] = useState([]); // each meeting comes with the student's name
  const [tab, setTab] = useState('meetings');
  const [meetingToCancel, setMeetingToCancel] = useState(null);

  useEffect(() => {
    Promise.all([getAvailability(), getProfessorBookings()]).then(([avail, myMeetings]) => {
      setAvailability(avail);
      setMeetings(myMeetings);
    });
  }, [user.id]);

  const reload = useCallback(async () => {
    const [avail, myMeetings] = await Promise.all([getAvailability(), getProfessorBookings()]);
    setAvailability(avail);
    setMeetings(myMeetings);
  }, []);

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

  if (availability === null) return <LoadingSpinner />;

  return (
    <>
      <Tabs activeKey={tab} onSelect={(key) => setTab(key)} className="mb-3 bk-tabs" fill>
        <Tab eventKey="meetings" title="My meetings">
          <MeetingsList meetings={meetings} onStatus={handleStatus} onCancel={setMeetingToCancel} />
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
