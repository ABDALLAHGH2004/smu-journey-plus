// StudentExams.jsx  (Module 4 – Academic Progress)
// Student view of the Exams page:
//  - the next exam, highlighted, with a live countdown
//  - a month calendar (click a day to see its exams) + the list of upcoming exams
//  - past exams, greyed out

import { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { CalendarEvent, Clock, GeoAlt, Grid3x3Gap, Person } from 'react-bootstrap-icons';
import { useAuth } from '../../../../context/AuthContext';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import EmptyState from '../../../../components/EmptyState';
import { getStudentExams, isUpcomingExam, examStart } from '../../services/progressService';
import { todayString, formatLongDay } from '../../utils/dates';
import Countdown from '../Countdown';
import ExamTypeBadge from './ExamTypeBadge';
import ExamRow from './ExamRow';
import ExamCalendar from './ExamCalendar';

function StudentExams() {
  const { user } = useAuth();
  const [exams, setExams] = useState(null); // null = still loading
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    getStudentExams(user.id).then((list) => {
      setExams(list);
      // Select the day of the next exam, so the calendar opens on something useful.
      const next = list.find(isUpcomingExam);
      setSelectedDate(next ? next.date : todayString());
    });
  }, [user.id]);

  // Split into upcoming and past (recomputed only when the list changes).
  const upcoming = useMemo(() => (exams ? exams.filter(isUpcomingExam) : []), [exams]);
  const past = useMemo(() => (exams ? exams.filter((e) => !isUpcomingExam(e)).reverse() : []), [exams]);

  if (!exams) return <LoadingSpinner />;
  if (exams.length === 0) return <EmptyState icon={CalendarEvent} title="No exams scheduled yet" />;

  const next = upcoming[0];
  const examsOfSelectedDay = exams.filter((e) => e.date === selectedDate);

  return (
    <>
      {/* ---------- Next exam ---------- */}
      {next ? (
        <div className="pg-next card-surface">
          <div className="pg-next__label">Next exam</div>
          <div className="pg-next__title">
            {next.courseCode} – {next.courseName} <ExamTypeBadge type={next.type} />
          </div>
          <div className="pg-exam__details">
            <span>
              <Clock /> {formatLongDay(next.date)}, {next.start}–{next.end}
            </span>
            <span>
              <GeoAlt /> {next.room}
            </span>
            <span>
              <Grid3x3Gap /> Seat {next.seat}
            </span>
            <span>
              <Person /> {next.professor}
            </span>
          </div>
          <Countdown target={examStart(next)} />
        </div>
      ) : (
        <EmptyState icon={CalendarEvent} title="No upcoming exams" message="All your exams are done." />
      )}

      <Row xs={1} lg={2} className="g-3">
        {/* ---------- Calendar + exams of the selected day ---------- */}
        <Col>
          <div className="pg-panel card-surface">
            <ExamCalendar
              exams={exams}
              initialDate={selectedDate || todayString()}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          </div>

          <h3 className="pg-section-title">{selectedDate ? formatLongDay(selectedDate) : 'Pick a day'}</h3>
          {examsOfSelectedDay.length === 0 && <p className="pg-small">No exam on this day.</p>}
          {examsOfSelectedDay.map((exam) => (
            <ExamRow key={exam.id} exam={exam} />
          ))}
        </Col>

        {/* ---------- Lists ---------- */}
        <Col>
          <h3 className="pg-section-title mt-0">Upcoming exams ({upcoming.length})</h3>
          {upcoming.length === 0 && <p className="pg-small">No upcoming exams.</p>}
          {upcoming.map((exam) => (
            <ExamRow key={exam.id} exam={exam} />
          ))}

          <h3 className="pg-section-title">Past exams ({past.length})</h3>
          {past.length === 0 && <p className="pg-small">No past exams.</p>}
          {past.map((exam) => (
            <ExamRow key={exam.id} exam={exam} />
          ))}
        </Col>
      </Row>
    </>
  );
}

export default StudentExams;
