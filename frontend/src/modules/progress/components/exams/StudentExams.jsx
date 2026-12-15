// StudentExams.jsx  (Module 4 – Academic Progress)
// Student view of the Exams page:
//  - the next exam, highlighted, with a live countdown
//  - a month calendar (click a day to see its exams) + the list of upcoming exams
//  - past exams, greyed out

import { useState, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { CalendarEvent, Clock, GeoAlt, Grid3x3Gap, Person } from 'react-bootstrap-icons';
import { useLoad } from '../../../../hooks/useLoad';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import ErrorState from '../../../../components/ErrorState';
import EmptyState from '../../../../components/EmptyState';
import { getStudentExams, isUpcomingExam, examStart } from '../../services/progressService';
import { todayString, formatLongDay } from '../../../../utils/dates';
import Countdown from '../Countdown';
import ExamTypeBadge from './ExamTypeBadge';
import ExamRow from './ExamRow';
import ExamCalendar from './ExamCalendar';

function StudentExams() {
  const { data: exams, error, reload } = useLoad(getStudentExams);
  const [clickedDate, setClickedDate] = useState(''); // '' = no day clicked yet

  // Split into upcoming and past (recomputed only when the list changes).
  const upcoming = useMemo(() => (exams ? exams.filter(isUpcomingExam) : []), [exams]);
  const past = useMemo(() => (exams ? exams.filter((e) => !isUpcomingExam(e)).reverse() : []), [exams]);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!exams) return <LoadingSpinner />;
  if (exams.length === 0) return <EmptyState icon={CalendarEvent} title="No exams scheduled yet" />;

  const next = upcoming[0];
  // Until a day is clicked, show the day of the next exam: the calendar opens on something useful.
  const selectedDate = clickedDate || (next ? next.date : todayString());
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
              initialDate={selectedDate}
              selectedDate={selectedDate}
              onSelectDate={setClickedDate}
            />
          </div>

          <h2 className="pg-section-title">{formatLongDay(selectedDate)}</h2>
          {examsOfSelectedDay.length === 0 && <p className="pg-small">No exam on this day.</p>}
          {examsOfSelectedDay.map((exam) => (
            <ExamRow key={exam.id} exam={exam} />
          ))}
        </Col>

        {/* ---------- Lists ---------- */}
        <Col>
          <h2 className="pg-section-title mt-0">Upcoming exams ({upcoming.length})</h2>
          {upcoming.length === 0 && <p className="pg-small">No upcoming exams.</p>}
          {upcoming.map((exam) => (
            <ExamRow key={exam.id} exam={exam} />
          ))}

          <h2 className="pg-section-title">Past exams ({past.length})</h2>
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
