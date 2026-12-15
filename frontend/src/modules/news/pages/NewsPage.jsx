// NewsPage.jsx  (News, /news)
// All the campus news, newest first. A title opens the full article (/news/:id).
// Everyone reads; the admin can add.

import { useState, useCallback } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { Plus, Newspaper } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import { useUrlFilters } from '../../../hooks/useUrlFilters';
import PageHeader from '../../../components/PageHeader';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import EmptyState from '../../../components/EmptyState';
import PageNav from '../../../components/PageNav';
import NewsCard from '../components/NewsCard';
import NewsFormModal from '../components/NewsFormModal';
import { getNews, addNews } from '../services/newsService';
import '../news.css';

const DEFAULT_FILTERS = { page: '1' }; // the page number is in the address: /news?page=2

function NewsPage() {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [showForm, setShowForm] = useState(false);
  const { filters, setFilter } = useUrlFilters(DEFAULT_FILTERS);
  const load = useCallback(() => getNews(filters.page), [filters.page]);
  const { data: result, error, reload } = useLoad(load);

  // Called by NewsFormModal. If the server refuses, the form shows its message.
  const handleCreate = async (data) => {
    await addNews(data); // the server notifies every student
    setShowForm(false);
    showToast('News published. All students were notified.', 'success');
    reload();
  };

  return (
    <>
      <PageHeader
        title="Campus news"
        subtitle="Conferences, research and student life at MedTech-SMU."
        actions={
          user.role === 'admin' && (
            <Button variant="primary" onClick={() => setShowForm(true)}>
              <Plus size={20} /> Add news
            </Button>
          )
        }
      />

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}
      {!error && result && result.total === 0 && <EmptyState icon={Newspaper} title="No news yet" />}
      {!error && result && result.total > 0 && (
        <>
          <Row xs={1} sm={2} xl={3} className="g-3">
            {result.items.map((item) => (
              <Col key={item.id}>
                <NewsCard news={item} headingLevel={2} />
              </Col>
            ))}
          </Row>
          <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="news" />
        </>
      )}

      {showForm && <NewsFormModal onSave={handleCreate} onClose={() => setShowForm(false)} />}
    </>
  );
}

export default NewsPage;
