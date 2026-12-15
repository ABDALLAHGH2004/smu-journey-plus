// ExamRow.jsx  (Module 4 – Academic Progress)
// One exam in a list: date block, course, type, time, room, and
//   for a student:   seat + professor
//   for a professor: number of students
// Past exams are greyed out.
// Props:
//   exam     - an exam from progressService (getStudentExams, getProfessorExams, getAllExams)
//   children - optional buttons on the right (the admin's actions)

import { Link } from 'react-router-dom';
import { Clock, GeoAlt, Grid3x3Gap, People, Person } from 'react-bootstrap-icons';
import ExamTypeBadge from './ExamTypeBadge';
import { isUpcomingExam } from '../../services/progressService';
import { toDateTime, formatDay } from '../../../../utils/dates';

function ExamRow({ exam, children }) {
  const date = toDateTime(exam.date, '00:00');
  const past = !isUpcomingExam(exam);

  return (
    <div className={`pg-exam card-surface ${past ? 'pg-exam--past' : ''}`}>
      {/* Date block: "9" over "DEC" */}
      <div className="pg-exam__date">
        <div className="pg-exam__day">{date.getDate()}</div>
        <div className="pg-exam__month">{date.toLocaleDateString('en-GB', { month: 'short' })}</div>
      </div>

      <div className="pg-exam__main">
        <div className="pg-exam__title">
          {/* Opens the page of the exam */}
          <Link to={`/exams/${exam.id}`}>
            {exam.courseCode} – {exam.courseName}
          </Link>
          <ExamTypeBadge type={exam.type} />
          {past && <span className="pg-small">Done</span>}
        </div>

        <div className="pg-exam__details">
          <span>
            <Clock /> {formatDay(exam.date)}, {exam.start}–{exam.end}
          </span>
          <span>
            <GeoAlt /> {exam.room}
          </span>
          {/* Only students have a seat; only professors see the number of students */}
          {exam.seat && (
            <span>
              <Grid3x3Gap /> Seat {exam.seat}
            </span>
          )}
          {exam.studentCount !== undefined && (
            <span>
              <People /> {exam.studentCount} {exam.studentCount === 1 ? 'student' : 'students'}
            </span>
          )}
          {exam.professor && (
            <span>
              <Person /> {exam.professor}
            </span>
          )}
        </div>
      </div>
      {children && <div className="pg-exam__actions">{children}</div>}
    </div>
  );
}

export default ExamRow;
