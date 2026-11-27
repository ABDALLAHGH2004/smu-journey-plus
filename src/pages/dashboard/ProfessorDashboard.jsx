// ProfessorDashboard.jsx
// Professor home page, same layout as the student one, with the professor's own data:
//   1. greeting + next 7 days + quick actions | next exam of a course they teach (dark card)
//   2. 4 stat cards: meetings, exams, room bookings, students
//   3. class average by course (bar chart) | students to follow (absences or low average)
//   4. coming up                            | campus news

import { useState, useEffect } from 'react';
import { Row, Col } from 'react-bootstrap';
import { PersonVideo3, CalendarEvent, DoorOpen, People } from 'react-bootstrap-icons';
import { getAllCourses, getCurrentAverage, needsAbsenceAlert, PASS_GRADE, FULL_CREDIT_GRADE } from '../../services/courseService';
import { getUsersByRole } from '../../services/userService';
import { getAgenda, countNextDays } from '../../services/agendaService';
import { getProfessorExams, isUpcomingExam } from '../../modules/progress/services/progressService';
import { formatDay } from '../../modules/progress/utils/dates';
import { getLatestNews } from '../../modules/news/services/newsService';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardIntro from './DashboardIntro';
import NextExamHero from './NextExamHero';
import BarChart from './BarChart';
import ComingUpCard from './ComingUpCard';
import NewsPreview from './NewsPreview';
import { weekSummary, whenAndWho, plural, average } from './dashboardHelpers';

const QUICK_ACTIONS = [
  { label: 'Set office hours', to: '/office-hours' },
  { label: 'Book a room', to: '/rooms' },
  { label: 'Exam schedule', to: '/exams' },
  { label: 'Post a lost item', to: '/lost-found' },
];

function ProfessorDashboard({ user }) {
  const [data, setData] = useState(null); // null = still loading

  useEffect(() => {
    Promise.all([getAllCourses(), getUsersByRole('student'), getAgenda(user), getProfessorExams(user.id), getLatestNews(3)]).then(
      ([allCourses, students, agenda, exams, news]) => {
        // One record per student and course: keep the ones of the courses this professor teaches.
        const records = allCourses
          .filter((c) => c.professorId === user.id)
          .map((c) => ({ ...c, average: getCurrentAverage(c) }));
        setData({ records, students, agenda, exams: exams.filter(isUpcomingExam), news });
      }
    );
  }, [user]);

  if (!data) return <LoadingSpinner />;

  const { records, students, agenda, exams, news } = data;

  const meetings = agenda.filter((item) => item.kind === 'meeting');
  const rooms = agenda.filter((item) => item.kind === 'room');
  const nextExam = exams[0] || null;
  const studentCount = new Set(records.map((r) => r.studentId)).size; // a Set removes duplicates
  const codes = [...new Set(records.map((r) => r.code))];

  // Class average per course = average of the students' current averages.
  const chartRows = codes
    .map((code) => {
      const averages = records.filter((r) => r.code === code && r.average !== null).map((r) => r.average);
      return { code, value: average(averages) };
    })
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
    .map((row) => ({
      label: row.code,
      value: row.value ?? 0,
      text: row.value === null ? '—' : row.value.toFixed(1),
      danger: row.value !== null && row.value < PASS_GRADE,
    }));

  // Students to follow: 1 absence from elimination, or under the pass mark (PASS_GRADE = 45).
  const studentName = (id) => {
    const s = students.find((u) => u.id === id);
    return s ? `${s.firstName} ${s.lastName}` : id;
  };
  const toFollow = records
    .filter((r) => needsAbsenceAlert(r) || (r.average !== null && r.average < PASS_GRADE))
    .map((r) => ({
      id: r.id,
      name: studentName(r.studentId),
      code: r.code,
      reason: needsAbsenceAlert(r) ? `${r.absences}/${r.maxAbsences} absences` : `Average ${r.average.toFixed(1)}`,
    }));

  return (
    <>
      <div className="dash-top">
        <DashboardIntro user={user} summary={`${user.department} · ${weekSummary(countNextDays(agenda))}`} actions={QUICK_ACTIONS} />
        <NextExamHero
          label="Next exam you teach"
          exam={nextExam}
          details={nextExam && `${formatDay(nextExam.date)} · ${nextExam.start}–${nextExam.end} · ${nextExam.room} · ${plural(nextExam.studentCount, 'student')}`}
          total={exams.length}
        />
      </div>

      <Row xs={2} lg={4} className="g-3 mb-3">
        <Col>
          <StatCard
            label="Upcoming meetings"
            shortLabel="Meetings"
            value={meetings.length}
            icon={PersonVideo3}
            caption={meetings[0] ? `Next: ${whenAndWho(meetings[0])}` : 'No meeting booked'}
            to="/office-hours"
          />
        </Col>
        <Col>
          <StatCard
            label="Upcoming exams"
            shortLabel="Exams"
            value={exams.length}
            icon={CalendarEvent}
            variant="warning"
            caption={nextExam ? `Next: ${formatDay(nextExam.date)} · ${nextExam.courseCode}` : 'No exam planned'}
            to="/exams"
          />
        </Col>
        <Col>
          <StatCard
            label="Room bookings"
            value={rooms.length}
            icon={DoorOpen}
            variant="success"
            caption={rooms[0] ? `Next: ${whenAndWho(rooms[0])}` : 'No room booked'}
            to="/rooms"
          />
        </Col>
        <Col>
          <StatCard
            label="Students"
            value={studentCount}
            icon={People}
            variant="danger"
            caption={toFollow.length > 0 ? `${plural(toFollow.length, 'student')} to follow` : `In ${plural(codes.length, 'course')}`}
            captionDanger={toFollow.length > 0}
          />
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col lg={7}>
          <section className="card-surface card-surface--lg h-100">
            <div className="card-title-row flex-wrap">
              <div>
                <h3>Class average by course</h3>
                <div className="dash-small">Average of your students · graded parts only</div>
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
            {chartRows.length === 0 ? (
              <p className="text-muted-custom mb-0">No course this semester.</p>
            ) : (
              <BarChart
                rows={chartRows}
                max={100}
                ariaLabel={`Class average by course out of 100. Pass mark ${PASS_GRADE}, full credit ${FULL_CREDIT_GRADE}.`}
                markers={[
                  { value: PASS_GRADE, label: 'pass' },
                  { value: FULL_CREDIT_GRADE, label: 'full', dashed: true },
                ]}
              />
            )}
          </section>
        </Col>
        <Col lg={5}>
          <section className="card-surface card-surface--lg h-100">
            <div className="card-title-row">
              <h3>Students to follow</h3>
            </div>
            {toFollow.length === 0 ? (
              <p className="text-muted-custom mb-0">All your students are on track.</p>
            ) : (
              <ul className="dash-follow">
                {toFollow.map((s) => (
                  <li key={s.id}>
                    <div>
                      <div className="fw-bold">{s.name}</div>
                      <div className="dash-small">{s.code}</div>
                    </div>
                    <span className="status-pill status-pill--danger">{s.reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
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

export default ProfessorDashboard;
