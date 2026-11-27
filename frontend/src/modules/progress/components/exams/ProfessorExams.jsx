// ProfessorExams.jsx  (Module 4 – Academic Progress)
// Professor view of the Exams page: the exams of the courses they teach,
// with the room and the number of students.

import { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { CalendarEvent, People, CheckCircle } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import StatCard from '../../../../components/StatCard';
import { getProfessorExams, isUpcomingExam } from '../../services/progressService';
import ExamRow from './ExamRow';

function ProfessorExams() {
  const { user } = useAuth();
  const [exams, setExams] = useState(null); // null = still loading

  useEffect(() => {
    getProfessorExams(user.id).then(setExams);
  }, [user.id]);

  const upcoming = useMemo(() => (exams ? exams.filter(isUpcomingExam) : []), [exams]);
  const past = useMemo(() => (exams ? exams.filter((e) => !isUpcomingExam(e)).reverse() : []), [exams]);

  if (!exams) return <LoadingSpinner />;
  if (exams.length === 0) {
    return <EmptyState icon={CalendarEvent} title="No exams" message="None of your courses has an exam scheduled." />;
  }

  // Students to supervise in the upcoming exams.
  const upcomingStudents = upcoming.reduce((sum, e) => sum + e.studentCount, 0);

  return (
    <>
      <Row xs={1} sm={3} className="g-3 mb-3">
        <Col>
          <StatCard label="Upcoming exams" value={upcoming.length} icon={CalendarEvent} variant="warning" />
        </Col>
        <Col>
          <StatCard label="Students in upcoming exams" value={upcomingStudents} icon={People} />
        </Col>
        <Col>
          <StatCard label="Exams done" value={past.length} icon={CheckCircle} variant="success" />
        </Col>
      </Row>

      <h3 className="pg-section-title">Upcoming exams</h3>
      {upcoming.length === 0 && <p className="pg-small">No upcoming exams.</p>}
      {upcoming.map((exam) => (
        <ExamRow key={exam.id} exam={exam} />
      ))}

      <h3 className="pg-section-title">Past exams</h3>
      {past.length === 0 && <p className="pg-small">No past exams.</p>}
      {past.map((exam) => (
        <ExamRow key={exam.id} exam={exam} />
      ))}
    </>
  );
}

export default ProfessorExams;
