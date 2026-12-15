// DegreeProgressPage.jsx  (Module 4 – Academic Progress)
// Credits completed / in progress / remaining with a big progress bar,
// the estimated graduation semester, and the lists of courses.

import { useCallback, useMemo } from 'react';
import { Row, Col, ProgressBar } from 'react-bootstrap';
import { CheckCircle, HourglassSplit, ListTask, Mortarboard, InfoCircle } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import StatCard from '../../../components/StatCard';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import { getDegreeProgress } from '../services/progressService';
import CourseList from '../components/degree/CourseList';
import '../progress.css';

// A short note under a grade when it is NOT full credit (MedTech rule: pass 45, full credit 50).
// status comes from getGradeStatus(): 'fail' | 'passed' | 'full' (null = not graded yet).
function StatusNote({ status }) {
  if (status === 'passed') return <div className="pg-small pg-text--warning">no full credit</div>;
  if (status === 'fail') return <div className="pg-small pg-text--danger">below pass</div>;
  return null;
}

function DegreeProgressPage() {
  const { user } = useAuth();
  const load = useCallback(() => getDegreeProgress(user), [user]);
  const { data: progress, error, reload } = useLoad(load);

  // Completed courses grouped by semester: { 'Fall 2024': [...], 'Spring 2025': [...] }
  const bySemester = useMemo(() => {
    const groups = {};
    if (!progress) return groups;
    progress.completed.forEach((course) => {
      if (!groups[course.semester]) groups[course.semester] = [];
      groups[course.semester].push(course);
    });
    return groups;
  }, [progress]);

  const header = <PageHeader title="Degree progress" subtitle={`${user.program} · Year ${user.year}`} />;

  if (!progress) {
    return (
      <>
        {header}
        {error ? <ErrorState error={error} onRetry={reload} /> : <LoadingSpinner />}
      </>
    );
  }

  const { estimate } = progress;
  // Width of each part of the bar, in % of the required credits.
  const donePercent = (progress.creditsCompleted / progress.creditsRequired) * 100;
  const nowPercent = (progress.creditsInProgress / progress.creditsRequired) * 100;

  return (
    <>
      {header}

      <Row xs={1} sm={2} lg={4} className="g-3 mb-3">
        <Col>
          <StatCard label="Credits completed" value={progress.creditsCompleted} icon={CheckCircle} variant="success" />
        </Col>
        <Col>
          <StatCard label="In progress this semester" value={progress.creditsInProgress} icon={HourglassSplit} />
        </Col>
        <Col>
          <StatCard label="Remaining after this semester" value={progress.creditsRemaining} icon={ListTask} variant="warning" />
        </Col>
        <Col>
          <StatCard label="Estimated graduation" value={estimate.graduation} icon={Mortarboard} />
        </Col>
      </Row>

      {/* ---------- Big progress bar ---------- */}
      <div className="pg-panel card-surface">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-2">
          <div>
            <div className="pg-big-percent">{progress.percentDone}%</div>
            <div className="pg-small">
              {progress.creditsCompleted} of {progress.creditsRequired} credits completed
            </div>
          </div>
          <div className="pg-small text-end">
            <strong className="text-body">{progress.creditsLeft} credits left</strong>
            <br />
            ({progress.creditsInProgress} in progress + {progress.creditsRemaining} after)
          </div>
        </div>

        {/* Stacked bar: React-Bootstrap puts the parts side by side */}
        <ProgressBar className="pg-bar" aria-label="Degree progress">
          <ProgressBar className="pg-bar__done" now={donePercent} label={`${progress.creditsCompleted}`} key="done" />
          <ProgressBar className="pg-bar__now" now={nowPercent} label={`${progress.creditsInProgress}`} key="now" />
        </ProgressBar>

        <div className="pg-legend">
          <span>
            <span className="pg-dot pg-dot--done" />
            Completed ({progress.creditsCompleted})
          </span>
          <span>
            <span className="pg-dot pg-dot--now" />
            In progress ({progress.creditsInProgress})
          </span>
          <span>
            <span className="pg-dot pg-dot--left" />
            Remaining ({progress.creditsRemaining})
          </span>
        </div>

        {/* How the graduation semester is estimated */}
        <p className="pg-small mt-3 mb-0 d-flex gap-2">
          <InfoCircle className="flex-shrink-0 mt-1" />
          <span>
            <strong className="text-body">Estimated graduation: {estimate.graduation}.</strong>{' '}
            {estimate.usesNormalPace
              ? `We count ${estimate.averagePerSemester} credits per semester, the normal pace: the app does not have enough of your past credits to use your own.`
              : `So far you completed ${progress.creditsCompleted} credits in ${estimate.semestersDone} semesters, about ${estimate.averagePerSemester} credits per semester.`}{' '}
            After this semester ({estimate.currentSemester}), {progress.creditsRemaining} credits are left: at that
            pace you need {estimate.semestersLeft} more{' '}
            {estimate.semestersLeft === 1 ? 'semester' : 'semesters'}. This is only an estimate.
          </span>
        </p>
      </div>

      {/* ---------- Lists of courses ---------- */}
      <Row xs={1} lg={2} className="g-3">
        <Col>
          <div className="pg-panel card-surface h-100">
            <h2 className="pg-section-title">
              Completed courses ({progress.completed.length} · {progress.creditsCompleted} credits)
            </h2>
            {/* Object.entries: [['Fall 2024', [...]], ['Spring 2025', [...]], ...] */}
            {Object.entries(bySemester).map(([semester, courses]) => (
              <div key={semester} className="mb-3">
                <div className="fw-semibold text-accent mt-2">{semester}</div>
                <CourseList
                  courses={courses}
                  renderSide={(c) => (
                    <>
                      <strong>{c.letter}</strong>
                      <div className="pg-small">{c.grade}/100</div>
                      <StatusNote status={c.status} />
                    </>
                  )}
                />
              </div>
            ))}
            {progress.completed.length === 0 && <p className="pg-small">No completed courses yet.</p>}
          </div>
        </Col>

        <Col>
          <div className="pg-panel card-surface">
            <h2 className="pg-section-title">
              This semester ({progress.current.length} · {progress.creditsInProgress} credits)
            </h2>
            <CourseList
              courses={progress.current}
              emptyText="No courses this semester."
              renderSide={(c) => (
                <>
                  <strong>{c.letter}</strong>
                  <div className="pg-small">{c.average === null ? 'not graded' : `avg ${c.average}`}</div>
                  <StatusNote status={c.status} />
                </>
              )}
            />
          </div>

          <div className="pg-panel card-surface">
            <h2 className="pg-section-title">
              Remaining required courses ({progress.remaining.length} · {progress.creditsRemaining} credits)
            </h2>
            <CourseList courses={progress.remaining} emptyText="Nothing left: congratulations!" />
          </div>
        </Col>
      </Row>
    </>
  );
}

export default DegreeProgressPage;
