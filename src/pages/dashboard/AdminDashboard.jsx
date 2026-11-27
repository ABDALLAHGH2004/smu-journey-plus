// AdminDashboard.jsx
// Administration home page, same style, with the admin's own data:
//   1. greeting + what is waiting + quick actions | "Waiting for you" (dark card)
//   2. 4 stat cards: users, open requests, absence proofs, lost & found
//   3. requests by status (bar chart)              | room reservations coming up
//   4. campus news (full width)

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col } from 'react-bootstrap';
import { People, FileEarmarkText, CalendarX, Search } from 'react-bootstrap-icons';
import { getUsers } from '../../services/userService';
import { getAgenda } from '../../services/agendaService';
import { getItems } from '../../modules/lostfound/services/lostFoundService';
import { getAllRequests, OPEN_STATUSES } from '../../modules/requests/services/requestService';
import { getAllJustifications } from '../../modules/requests/services/absenceService';
import { getLatestNews } from '../../modules/news/services/newsService';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import DashboardIntro from './DashboardIntro';
import BarChart from './BarChart';
import ComingUpCard from './ComingUpCard';
import NewsPreview from './NewsPreview';
import { plural, joinWithAnd } from './dashboardHelpers';

const QUICK_ACTIONS = [
  { label: 'Process requests', to: '/requests' },
  { label: 'Review absence proofs', to: '/absences' },
  { label: 'Add news', to: '/news' },
  { label: 'Moderate Lost & Found', to: '/admin' },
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
  const [data, setData] = useState(null); // null = still loading

  useEffect(() => {
    Promise.all([getUsers(), getAllRequests(), getAllJustifications(), getItems(), getAgenda(user), getLatestNews(3)]).then(
      ([users, requests, proofs, items, agenda, news]) => setData({ users, requests, proofs, items, agenda, news })
    );
  }, [user]);

  if (!data) return <LoadingSpinner />;

  const { users, requests, proofs, items, agenda, news } = data;

  const newRequests = requests.filter((r) => r.status === 'pending').length;
  const openRequests = requests.filter((r) => OPEN_STATUSES.includes(r.status)).length;
  const readyRequests = requests.filter((r) => r.status === 'ready').length;
  const proofsToReview = proofs.filter((j) => j.status === 'pending').length;
  const foundWaiting = items.filter((i) => i.type === 'found' && i.status === 'open').length;
  const lostCount = items.filter((i) => i.type === 'lost').length;
  const studentCount = users.filter((u) => u.role === 'student').length;
  const professorCount = users.filter((u) => u.role === 'professor').length;

  // "2 new requests, 3 absence proofs and 1 found item are waiting for you."
  const waitingParts = [];
  if (newRequests) waitingParts.push(plural(newRequests, 'new request'));
  if (proofsToReview) waitingParts.push(plural(proofsToReview, 'absence proof'));
  if (foundWaiting) waitingParts.push(plural(foundWaiting, 'found item'));
  const summary =
    waitingParts.length > 0 ? `${joinWithAnd(waitingParts)} waiting for you.` : 'Nothing is waiting for you. Well done!';

  const chartRows = REQUEST_STATUSES.map((s) => {
    const count = requests.filter((r) => r.status === s.value).length;
    return { label: s.label, value: count, text: String(count) };
  });
  const maxCount = Math.max(1, ...chartRows.map((row) => row.value)); // at least 1 (no division by 0)

  // Rows of the dark "Waiting for you" card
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
                  <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Row xs={2} lg={4} className="g-3 mb-3">
        <Col>
          <StatCard
            label="Users"
            value={users.length}
            icon={People}
            caption={`${plural(studentCount, 'student')} · ${plural(professorCount, 'professor')}`}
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
            caption={`${proofs.length} received in total`}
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
                <h3>Requests by status</h3>
                <div className="dash-small">All document requests</div>
              </div>
              <Link to="/requests" className="card-link">
                Open the queue →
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
