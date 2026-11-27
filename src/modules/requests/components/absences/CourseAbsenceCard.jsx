// CourseAbsenceCard.jsx
// One course: absences / maximum allowed, a colored progress bar and a message.
// The level comes from getAbsenceLevel() in courseService, the SAME function the dashboard
// alerts use, so both always agree.
// Props:
//   course    - one course of the student
//   onJustify - open the "Justify an absence" form for this course

import { Button, ProgressBar } from 'react-bootstrap';
import { getAbsenceLevel } from '../../../../services/courseService';

// level -> Bootstrap color of the bar and of the message
const LEVEL_COLORS = {
  ok: 'success',
  caution: 'warning',
  last: 'danger',
  eliminated: 'danger',
};

function CourseAbsenceCard({ course, onJustify }) {
  const level = getAbsenceLevel(course);
  const color = LEVEL_COLORS[level];
  const left = course.maxAbsences - course.absences;
  // Percentage for the bar, never more than 100.
  const percent = Math.min(100, (course.absences / course.maxAbsences) * 100);
  const isDanger = level === 'last' || level === 'eliminated';

  // Message under the bar, depending on the level.
  const messages = {
    ok: `${left} absences left before elimination.`,
    caution: `Careful: only ${left} absences left.`,
    last: `1 more absence in ${course.code} and you're eliminated.`,
    eliminated: `Limit reached: you are eliminated from ${course.code}. An approved justification removes one absence.`,
  };

  return (
    <div className={`rq-course card-surface ${isDanger ? 'rq-course--danger' : ''}`}>
      <div className="rq-course__head">
        <div>
          <div className="fw-semibold">{course.code}</div>
          <div className="small">{course.name}</div>
          <div className="small text-muted-custom">{course.professor}</div>
        </div>
        <div className="rq-course__count">
          {course.absences}
          <small>/{course.maxAbsences}</small>
        </div>
      </div>

      <ProgressBar
        now={percent}
        variant={color}
        aria-label={`${course.code}: ${course.absences} of ${course.maxAbsences} absences`}
      />

      <div className={`rq-course__message text-${color}`}>{messages[level]}</div>

      <div className="rq-course__footer">
        {/* Nothing to justify without absences */}
        <Button variant="outline-primary" size="sm" disabled={course.absences === 0} onClick={onJustify}>
          Justify an absence
        </Button>
      </div>
    </div>
  );
}

export default CourseAbsenceCard;
