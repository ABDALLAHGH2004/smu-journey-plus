// AdminDashboardPage.jsx  (Module 1 – Admin dashboard, admin only)
// Statistics counted by MongoDB (GET /api/admin/stats), a bar chart of items per category,
// user management (UsersSection) and moderation of Lost & Found posts (PostsSection).

import { useState } from 'react';
import { Row, Col } from 'react-bootstrap';
import { Mortarboard, PersonBadge, ShieldCheck, QuestionCircle, BoxSeam, CheckCircle } from 'react-bootstrap-icons';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import StatCard from '../../../components/StatCard';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import { getAdminStats } from '../services/lostFoundService';
import CategoryBarChart from '../components/CategoryBarChart';
import UsersSection from '../components/UsersSection';
import PostsSection from '../components/PostsSection';
import '../lostfound.css';

function AdminDashboardPage() {
  const { data: stats, error, reload } = useLoad(getAdminStats);
  // +1 when a user is deleted: their posts are gone too, so the list of posts starts again.
  const [postsVersion, setPostsVersion] = useState(0);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!stats) return <LoadingSpinner />;

  const handleUsersChange = () => {
    reload();
    setPostsVersion((n) => n + 1);
  };

  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Users and Lost & Found at a glance." />

      <Row xs={1} sm={2} lg={3} className="g-3">
        <Col>
          <StatCard label="Students" value={stats.students} icon={Mortarboard} />
        </Col>
        <Col>
          <StatCard label="Professors" value={stats.professors} icon={PersonBadge} />
        </Col>
        <Col>
          <StatCard label="Admins" value={stats.admins} icon={ShieldCheck} />
        </Col>
        <Col>
          <StatCard label="Open lost items" value={stats.openLost} icon={QuestionCircle} variant="danger" />
        </Col>
        <Col>
          <StatCard label="Found items waiting" value={stats.openFound} icon={BoxSeam} variant="warning" />
        </Col>
        <Col>
          <StatCard label="Returned this month" value={stats.returnedThisMonth} icon={CheckCircle} variant="success" />
        </Col>
      </Row>

      <section className="lf-section card-surface">
        <h2 className="lf-section__title">Items per category</h2>
        <CategoryBarChart counts={stats.itemsPerCategory} />
      </section>

      <UsersSection onChange={handleUsersChange} />
      {/* key: a new number = a new, freshly loaded PostsSection */}
      <PostsSection key={postsVersion} onChange={reload} />
    </>
  );
}

export default AdminDashboardPage;
