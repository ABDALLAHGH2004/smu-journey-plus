// AdminDashboard.jsx
// Administration home page, same style, with the admin's own data:
//   1. greeting + what is waiting + quick actions | "Waiting for you" (dark card)
//   2. 4 stat cards: users, open requests, absence proofs, lost & found
//   3. requests by status (bar chart)              | room reservations coming up
//   4. campus news (full width)

import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';
import { People, FileEarmarkText, CalendarX, Search } from 'react-bootstrap-icons';
import { getDashboard } from '../../services/dashboardService';
import { getAgenda } from '../../services/agendaService';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorState from '../../components/ErrorState';
import { useLoad } from '../../hooks/useLoad';
import DashboardIntro from './DashboardIntro';
import BarChart from './BarChart';
import ComingUpCard from './ComingUpCard';
import NewsPreview from './NewsPreview';
import { plural, joinWithAnd } from './dashboardHelpers';

const QUICK_ACTIONS = [
  { label: 'Process requests', to: '/requests' },
  { label: 'Review absence proofs', to: '/absences' },
  { label: 'Add news', to: '/news' },
  { label: 'Plan exams', to: '/exams' },
];

// Bars of the "Requests by status" chart, in the order of the request life cycle.
const REQUEST_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'ready', label: 'Ready' },
  { value: 'collected', label: 'Collected' },
  { value: 'rejected', label: 'Rejected' },
];

function AdminDashboard({ user }) {
  const load = useCallback(async () => {
    // Every number is counted by MongoDB (GET /api/dashboard).
    const [dashboard, agenda] = await Promise.all([getDashboard(), getAgenda(user)]);
    return { ...dashboard, agenda };
  }, [user]);
  const { data, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LoadingSpinner />;

  const { requestsByStatus, openRequests, proofsToReview, proofsTotal, foundWaiting, lostCount, agenda, news } = data;
  const newRequests = requestsByStatus.pending;
  const readyRequests = requestsByStatus.ready;

  // "2 new requests, 3 absence proofs and 1 found item are waiting for you."
  const waitingParts = [];
  if (newRequests) waitingParts.push(plural(newRequests, 'new request'));
  if (proofsToReview) waitingParts.push(plural(proofsToReview, 'absence proof'));
  if (foundWaiting) waitingParts.push(plural(foundWaiting, 'found item'));
  const summary =
    waitingParts.length > 0 ? `${joinWithAnd(waitingParts)} waiting for you.` : 'Nothing is waiting for you.';

  const chartRows = REQUEST_STATUSES.map((s) => {
    const count = requestsByStatus[s.value];
    return { label: s.label, value: count, text: String(count) };
  });
  const maxCount = Math.max(1, ...chartRows.map((row) => row.value)); // at least 1 (no division by 0)

  // Rows of the "Waiting for you" panel
  const toDo = [
    { label: 'New requests', value: newRequests, to: '/requests' },
    { label: 'Absence proofs', value: proofsToReview, to: '/absences' },
    { label: 'Found items', value: foundWaiting, to: '/admin' },
  ];

  return (
    <>
      <div className="dash-top">
        <DashboardIntro user={user} summary={`University administration · ${summary}`} actions={QUICK_ACTIONS} />

        <section className="dash-hero" aria-label="Waiting for you">
          <div className="dash-hero__head">
            <span className="dash-hero__label">Waiting for you</span>
          </div>
          <ul className="dash-todo">
            {toDo.map((row) => (
              <li key={row.label}>
                <Link to={row.to} className="dash-todo__row">
                  <span className="dash-todo__value">{row.value}</span>
                  <span className="dash-todo__label">{row.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Row xs={2} lg={4} className="g-4 mb-4">
        <Col>
          <StatCard
            label="Users"
            value={data.totalUsers}
            icon={People}
            caption={`${plural(data.students, 'student')} · ${plural(data.professors, 'professor')}`}
          />
        </Col>
        <Col>
          <StatCard
            label="Open requests"
            shortLabel="Requests"
            value={openRequests}
            icon={FileEarmarkText}
            variant="warning"
            caption={`${readyRequests} ready to collect`}
            to="/requests"
          />
        </Col>
        <Col>
          <StatCard
            label="Absence proofs to review"
            shortLabel="Proofs to review"
            value={proofsToReview}
            icon={CalendarX}
            variant="danger"
            caption={`${proofsTotal} received in total`}
            to="/absences"
          />
        </Col>
        <Col>
          <StatCard
            label="Lost items posted"
            shortLabel="Lost items"
            value={lostCount}
            icon={Search}
            variant="success"
            caption={`${plural(foundWaiting, 'found item')} waiting`}
            to="/admin"
          />
        </Col>
      </Row>

      <Row className="g-3 mb-3">
        <Col lg={7}>
          <section className="card-surface card-surface--lg h-100">
            <div className="card-title-row">
              <div>
                <h2>Requests by status</h2>
                <div className="dash-small">All document requests</div>
              </div>
              <Link to="/requests" className="card-link">
                Open the queue
              </Link>
            </div>
            <BarChart rows={chartRows} max={maxCount} ariaLabel="Number of document requests by status" />
          </section>
        </Col>
        <Col lg={5}>
          <ComingUpCard items={agenda} />
        </Col>
      </Row>

      <NewsPreview news={news} wide />
    </>
  );
}

export default AdminDashboard;
