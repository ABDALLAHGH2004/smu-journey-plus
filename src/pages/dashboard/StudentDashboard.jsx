// StudentDashboard.jsx
// Student home page (layout of the "Campus Daylight" design):
//   1. greeting + summary of the next 7 days + ONE absence alert + quick actions | next exam (dark card)
//   2. 4 stat cards: bookings, requests, absences, credits
//   3. current average by course (bar chart)  | degree progress ring + attendance
//   4. coming up                              | campus news
// Every number comes from a service. Everything is loaded once, with Promise.all.

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';
import { CalendarCheck, FileEarmarkText, CalendarX, Mortarboard } from 'react-bootstrap-icons';
import {
  getCoursesByStudent,
  needsAbsenceAlert,
  getCurrentAverage,
  PASS_GRADE,
  FULL_CREDIT_GRADE,
} from '../../services/courseService';
import { getAgenda, countNextDays } from '../../services/agendaService';
import { getMyRequests } from '../../modules/requests/services/requestService';
import { getDocLabel } from '../../modules/requests/constants';
import { getUpcomingExams, getDegreeProgress, getFinalGoals, byRisk } from '../../modules/progress/services/progressService';
import { formatDay } from '../../modules/progress/utils/dates';
import { getLatestNews } from '../../modules/news/services/newsService';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardIntro from './DashboardIntro';
import NextExamHero from './NextExamHero';
import AbsenceAlert from './AbsenceAlert';
import BarChart from './BarChart';
import DegreeRing from './DegreeRing';
import AttendanceCard from './AttendanceCard';
import ComingUpCard from './ComingUpCard';
import NewsPreview from './NewsPreview';
import { weekSummary, whenAndWho, plural } from './dashboardHelpers';

const QUICK_ACTIONS = [
  { label: 'Book office hours', to: '/office-hours' },
  { label: 'Request a document', to: '/requests' },
  { label: 'Post a lost item', to: '/lost-found' },
  { label: 'Book a room', to: '/rooms' },
];

// Requests still waiting: "Transcript pending · Internship agreement in progress"
const STATUS_WORDS = { pending: 'pending', in_progress: 'in progress' };

// The sentence under the chart: the most at-risk course, with the SAME function and order
// as the Final exam calculator (getFinalGoals + byRisk), so both pages always agree.
function riskSentence(courses) {
  const worst = courses
    .filter((c) => c.average !== null)
    .map((c) => ({ code: c.code, goals: getFinalGoals(c) }))
    .sort(byRisk)[0];
  if (!worst) return { code: null, text: 'No grades yet this semester.' };

  const { pass, full } = worst.goals;
  if (pass.status === 'impossible')
    return { code: worst.code, text: `can't reach ${PASS_GRADE} any more, even with 100 on the final.` };
  if (pass.status === 'possible') {
    const fullPart = full.status === 'possible' ? `${full.needed}/100 for full credit` : 'full credit is out of reach';
    return { code: worst.code, text: `needs ${pass.needed}/100 on the final to pass (${fullPart}).` };
  }
  // Every course is already passed: show the one furthest from full credit.
  if (full.status !== 'reached')
    return { code: worst.code, text: `is passed; needs ${full.needed}/100 on the final for full credit (${FULL_CREDIT_GRADE}).` };
  return { code: null, text: 'Every course already has full credit.' };
}

function StudentDashboard({ user }) {
  const [data, setData] = useState(null); // null = still loading

  useEffect(() => {
    Promise.all([
      getCoursesByStudent(user.id),
      getAgenda(user),
      getMyRequests(user.id),
      getUpcomingExams(user.id),
      getDegreeProgress(user),
      getLatestNews(3),
    ]).then(([courses, agenda, requests, exams, progress, news]) => {
      // add the current average to every course once, here
      const withAverage = courses.map((c) => ({ ...c, average: getCurrentAverage(c) }));
      setData({ courses: withAverage, agenda, requests, exams, progress, news });
    });
  }, [user]);

  if (!data) return <LoadingSpinner />;

  const { courses, agenda, requests, exams, progress, news } = data;

  // ---------- Numbers for the cards ----------
  const atRisk = courses.filter(needsAbsenceAlert); // same rule as the Absences page
  const totalAbsences = courses.reduce((sum, c) => sum + c.absences, 0);
  const bookings = agenda.filter((item) => item.kind !== 'exam'); // meetings + rooms
  const waiting = requests.filter((r) => r.status === 'pending' || r.status === 'in_progress');
  const nextExam = exams[0] || null;
  const risk = riskSentence(courses);

  // Chart rows: highest average first, red under the pass mark.
  const chartRows = [...courses]
    .sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
    .map((c) => ({
      label: c.code,
      value: c.average ?? 0,
      text: c.average === null ? '—' : c.average.toFixed(1),
      danger: c.average !== null && c.average < PASS_GRADE,
    }));

  return (
    <>
      <div className="dash-top">
        <DashboardIntro user={user} summary={`${user.program} · ${weekSummary(countNextDays(agenda))}`} actions={QUICK_ACTIONS}>
          <AbsenceAlert courses={atRisk} />
        </DashboardIntro>

        <NextExamHero
          label="Next exam"
          exam={nextExam}
          details={nextExam && `${formatDay(nextExam.date)} · ${nextExam.start}–${nextExam.end} · ${nextExam.room} · Seat ${nextExam.seat}`}
          total={exams.length}
        />
      </div>

      {/* 2 cards per row on phones, 4 on large screens */}
      <Row xs={2} lg={4} className="g-3 mb-3">
        <Col>
          <StatCard
            label="Upcoming bookings"
            shortLabel="Bookings"
            value={bookings.length}
            icon={CalendarCheck}
            caption={bookings[0] ? `Next: ${whenAndWho(bookings[0])}` : 'Nothing booked'}
            to="/office-hours"
          />
        </Col>
        <Col>
          <StatCard
            label="Pending requests"
            shortLabel="Requests"
            value={waiting.length}
            icon={FileEarmarkText}
            variant="warning"
            caption={waiting.length > 0 ? waiting.map((r) => `${getDocLabel(r)} ${STATUS_WORDS[r.status]}`).join(' · ') : 'Nothing waiting'}
            to="/requests"
          />
        </Col>
        <Col>
          <StatCard
            label="Absences this semester"
            shortLabel="Absences"
            value={totalAbsences}
            icon={CalendarX}
            variant="danger"
            caption={atRisk.length > 0 ? `${plural(atRisk.length, 'course')} at risk` : 'No course at risk'}
            captionDanger={atRisk.length > 0}
            to="/absences"
          />
        </Col>
        <Col>
          <StatCard
            label="Credits completed"
            shortLabel="Credits"
            value={
              <>
                {progress.creditsCompleted} <small>/{progress.creditsRequired}</small>
              </>
            }
            icon={Mortarboard}
            variant="success"
            to="/progress"
          >
            {/* 2-color bar: completed (blue) + in progress this semester (lime) */}
            <div
              className="credit-bar"
              role="img"
              aria-label={`${progress.creditsCompleted} credits completed and ${progress.creditsInProgress} in progress out of ${progress.creditsRequired}`}
            >
              <span className="credit-bar__done" style={{ width: `${(progress.creditsCompleted / progress.creditsRequired) * 100}%` }} />
              <span className="credit-bar__now" style={{ width: `${(progress.creditsInProgress / progress.creditsRequired) * 100}%` }} />
            </div>
          </StatCard>
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col lg={8}>
          <section className="card-surface card-surface--lg h-100">
            <div className="card-title-row flex-wrap">
              <div>
                <h3>Current average by course</h3>
                <div className="dash-small">Graded parts only · final exams still to come</div>
              </div>
              <div className="dash-chart-legend" aria-hidden="true">
                <span>
                  <span className="dash-chart-legend__line" /> Pass {PASS_GRADE}
                </span>
                <span>
                  <span className="dash-chart-legend__line dash-chart-legend__line--dashed" /> Full credit {FULL_CREDIT_GRADE}
                </span>
              </div>
            </div>

            <BarChart
              rows={chartRows}
              max={100}
              ariaLabel={`Current average by course out of 100. Pass mark ${PASS_GRADE}, full credit ${FULL_CREDIT_GRADE}.`}
              markers={[
                { value: PASS_GRADE, label: 'pass' },
                { value: FULL_CREDIT_GRADE, label: 'full', dashed: true },
              ]}
            />

            <div className="dash-chart-footer">
              <span>
                {risk.code && <strong className="text-danger-custom">{risk.code} </strong>}
                {risk.text}
              </span>
              <Link to="/calculator" className="card-link">
                Open final calculator →
              </Link>
            </div>
          </section>
        </Col>
        <Col lg={4}>
          <div className="d-flex flex-column gap-3 h-100">
            <DegreeRing progress={progress} />
            <AttendanceCard courses={courses} />
          </div>
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={5}>
          <ComingUpCard items={agenda} />
        </Col>
        <Col lg={7}>
          <NewsPreview news={news} />
        </Col>
      </Row>
    </>
  );
}

export default StudentDashboard;
