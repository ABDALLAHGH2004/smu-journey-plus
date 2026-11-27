// NextExamHero.jsx
// The dark card next to the greeting: the next exam with a live countdown.
// (On phones it becomes a white floating card, see dashboard.css.)
// Props:
//   label     - small title ("Next exam", "Next exam you teach")
//   exam      - the exam (null = no upcoming exam)
//   details   - line under the course name ("Mon 30 Nov · 10:00–11:30 · Room 204 · Seat 05")
//   total     - number of upcoming exams (for the link)

import { Link } from 'react-router-dom';
import { CalendarCheck } from 'react-bootstrap-icons';
import Countdown from '../../modules/progress/components/Countdown';
import { examStart } from '../../modules/progress/services/progressService';
import { EXAM_TYPES } from '../../modules/progress/constants';

function NextExamHero({ label, exam, details, total }) {
  return (
    <section className="dash-hero" aria-label={label}>
      <div className="dash-hero__head">
        <span className="dash-hero__label">{label}</span>
        {exam && <span className="dash-hero__pill">{EXAM_TYPES[exam.type].label}</span>}
      </div>

      {exam ? (
        <>
          <h2 className="dash-hero__title">
            {exam.courseCode} · {exam.courseName}
          </h2>
          <div className="dash-hero__details">{details}</div>
          <Countdown target={examStart(exam)} />
        </>
      ) : (
        <div className="dash-hero__empty">
          <CalendarCheck size={28} aria-hidden="true" />
          <span>No upcoming exam. Enjoy the calm!</span>
        </div>
      )}

      <Link to="/exams" className="dash-hero__link">
        {total > 0 ? `See all ${total} upcoming exams →` : 'Open the exam calendar →'}
      </Link>
    </section>
  );
}

export default NextExamHero;
