// DashboardPage.jsx
// Home page. Shows "Hello {first name}" and different stat cards depending on the role.
// Every number comes from a module's service.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Alert, Button } from 'react-bootstrap';
import {
  CalendarCheck,
  FileEarmarkText,
  CalendarX,
  ExclamationTriangle,
  People,
  Search,
  ClipboardCheck,
  PersonVideo3,
  CalendarEvent,
  DoorOpen,
} from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import { getCoursesByStudent, needsAbsenceAlert } from '../services/courseService';
import { getUsers } from '../services/userService';
import { getItems } from '../modules/lostfound/services/lostFoundService';
import { getStudentBookings, getProfessorBookings, isUpcoming } from '../modules/bookings/services/bookingService';
import { getMyReservations, isUpcomingReservation } from '../modules/bookings/services/roomService';
import { todayString } from '../modules/bookings/utils/dates';
import { getMyRequests, getAllRequests, OPEN_STATUSES } from '../modules/requests/services/requestService';
import { getAllJustifications } from '../modules/requests/services/absenceService';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
// Module 4 – Academic Progress
import { getProfessorExams, isUpcomingExam } from '../modules/progress/services/progressService';
import NextExamCard from '../modules/progress/components/dashboard/NextExamCard';
import AtRiskCourseCard from '../modules/progress/components/dashboard/AtRiskCourseCard';

// ---------- Student ----------
function StudentDashboard({ user }) {
  const [courses, setCourses] = useState(null); // null = still loading
  const [upcomingBookings, setUpcomingBookings] = useState('…');
  const [pendingRequests, setPendingRequests] = useState('…');

  useEffect(() => {
    getCoursesByStudent(user.id).then(setCourses);
    // Upcoming office-hour meetings + upcoming room reservations.
    Promise.all([getStudentBookings(user.id), getMyReservations(user.id)]).then(([meetings, reservations]) => {
      setUpcomingBookings(meetings.filter(isUpcoming).length + reservations.filter(isUpcomingReservation).length);
    });
    // Requests still waiting for the administration (not ready yet).
    getMyRequests(user.id).then((requests) => {
      setPendingRequests(requests.filter((r) => r.status === 'pending' || r.status === 'in_progress').length);
    });
  }, [user.id]);

  if (!courses) return <LoadingSpinner />;

  const totalAbsences = courses.reduce((sum, c) => sum + c.absences, 0);
  // Courses where 1 more absence (or less) means elimination.
  // needsAbsenceAlert() is the SAME function the Absences page uses, so both always agree.
  const atRisk = courses.filter(needsAbsenceAlert);

  return (
    <>
      {atRisk.map((course) => (
        <Alert key={course.id} variant="warning" className="d-flex flex-wrap align-items-center gap-2">
          <ExclamationTriangle />
          <span className="flex-grow-1">
            <strong>{course.code}</strong>: {course.absences}/{course.maxAbsences} absences.{' '}
            {course.absences >= course.maxAbsences
              ? 'Limit reached: you are eliminated from this course.'
              : `1 more absence in ${course.code} and you're eliminated.`}
          </span>
          <Button as={Link} to="/absences" variant="outline-warning" size="sm">
            Justify an absence
          </Button>
        </Alert>
      ))}

      <Row xs={1} sm={2} lg={4} className="g-3">
        <Col>
          <StatCard label="Upcoming bookings" value={upcomingBookings} icon={CalendarCheck} />
        </Col>
        <Col>
          <StatCard label="Pending requests" value={pendingRequests} icon={FileEarmarkText} variant="warning" />
        </Col>
        <Col>
          <StatCard label="Absences this semester" value={totalAbsences} icon={CalendarX} variant="danger" />
        </Col>
        <Col>
          <StatCard
            label="Credits completed"
            value={`${user.creditsCompleted}/${user.creditsRequired}`}
            icon={ClipboardCheck}
            variant="success"
          />
        </Col>
      </Row>

      {/* Module 4 – Academic Progress: next exam (live countdown) + most at-risk course */}
      <Row xs={1} md={2} className="g-3 mt-0">
        <Col>
          <NextExamCard studentId={user.id} />
        </Col>
        <Col>
          <AtRiskCourseCard studentId={user.id} />
        </Col>
      </Row>
    </>
  );
}

// ---------- Professor ----------
function ProfessorDashboard({ user }) {
  const [meetingsToday, setMeetingsToday] = useState('…');
  const [roomsBooked, setRoomsBooked] = useState('…');
  const [upcomingExams, setUpcomingExams] = useState('…'); // Module 4

  useEffect(() => {
    getProfessorBookings(user.id).then((meetings) => {
      setMeetingsToday(meetings.filter((m) => m.status === 'booked' && m.date === todayString()).length);
    });
    getMyReservations(user.id).then((reservations) => {
      setRoomsBooked(reservations.filter(isUpcomingReservation).length);
    });
    // Module 4: exams of the courses this professor teaches that haven't ended yet.
    getProfessorExams(user.id).then((exams) => setUpcomingExams(exams.filter(isUpcomingExam).length));
  }, [user.id]);

  return (
    <Row xs={1} sm={2} lg={3} className="g-3">
      <Col>
        <StatCard label="Meetings today" value={meetingsToday} icon={PersonVideo3} />
      </Col>
      <Col>
        <StatCard label="Upcoming exams" value={upcomingExams} icon={CalendarEvent} variant="warning" />
      </Col>
      <Col>
        <StatCard label="Upcoming room bookings" value={roomsBooked} icon={DoorOpen} variant="success" />
      </Col>
    </Row>
  );
}

// ---------- Admin ----------
function AdminDashboard() {
  const [userCount, setUserCount] = useState(null);
  const [lostCount, setLostCount] = useState(null);
  const [openRequests, setOpenRequests] = useState(null);
  const [proofsToReview, setProofsToReview] = useState(null);

  useEffect(() => {
    getUsers().then((users) => setUserCount(users.length));
    // Number of "lost" posts (open or returned).
    getItems().then((items) => setLostCount(items.filter((item) => item.type === 'lost').length));
    // Requests not finished yet (pending, in progress or ready to collect).
    getAllRequests().then((requests) => setOpenRequests(requests.filter((r) => OPEN_STATUSES.includes(r.status)).length));
    getAllJustifications().then((list) => setProofsToReview(list.filter((j) => j.status === 'pending').length));
  }, []);

  return (
    <Row xs={1} sm={2} lg={4} className="g-3">
      <Col>
        <StatCard label="Users" value={userCount ?? '…'} icon={People} />
      </Col>
      <Col>
        <StatCard label="Open requests" value={openRequests ?? '…'} icon={FileEarmarkText} variant="warning" />
      </Col>
      <Col>
        <StatCard label="Absence proofs to review" value={proofsToReview ?? '…'} icon={CalendarX} variant="danger" />
      </Col>
      <Col>
        <StatCard label="Lost items posted" value={lostCount ?? '…'} icon={Search} variant="success" />
      </Col>
    </Row>
  );
}

function DashboardPage() {
  const { user } = useAuth();

  const subtitles = {
    student: `${user.program} · Year ${user.year}`,
    professor: user.department,
    admin: 'University administration',
  };

  return (
    <>
      <PageHeader title={`Hello ${user.firstName} 👋`} subtitle={subtitles[user.role]} />

      {/* Conditional rendering: one block per role */}
      {user.role === 'student' && <StudentDashboard user={user} />}
      {user.role === 'professor' && <ProfessorDashboard user={user} />}
      {user.role === 'admin' && <AdminDashboard />}
    </>
  );
}

export default DashboardPage;
