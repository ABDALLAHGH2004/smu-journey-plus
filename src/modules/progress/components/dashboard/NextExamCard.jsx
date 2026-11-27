// NextExamCard.jsx  (Module 4 – Academic Progress)
// Small dashboard card: the student's next exam with a live countdown. Links to /exams.
// It loads its own data, so the dashboard only has to write <NextExamCard studentId={user.id} />.
// Props:
//   studentId - id of the logged-in student

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarEvent } from 'react-bootstrap-icons';
import { getNextExam, examStart } from '../../services/progressService';
import { formatDay } from '../../utils/dates';
import { EXAM_TYPES } from '../../constants';
import Countdown from '../Countdown';
import '../../progress.css';

function NextExamCard({ studentId }) {
  const [exam, setExam] = useState(undefined); // undefined = loading, null = no exam

  useEffect(() => {
    getNextExam(studentId).then(setExam);
  }, [studentId]);

  return (
    <Link to="/exams" className="stat-card card-surface pg-dash-card">
      <div className="stat-card__icon stat-card__icon--warning">
        <CalendarEvent size={22} />
      </div>
      <div>
        {exam === undefined && <div className="stat-card__value">…</div>}
        {exam === null && <div className="pg-dash-card__value">No upcoming exam</div>}
        {exam && (
          <>
            <div className="pg-dash-card__value">
              {exam.courseCode} {EXAM_TYPES[exam.type].label.toLowerCase()}
            </div>
            <div className="pg-small">
              {formatDay(exam.date)}, {exam.start} · {exam.room}, seat {exam.seat}
            </div>
            <Countdown target={examStart(exam)} compact />
          </>
        )}
        <div className="stat-card__label">Next exam</div>
      </div>
    </Link>
  );
}

export default NextExamCard;
