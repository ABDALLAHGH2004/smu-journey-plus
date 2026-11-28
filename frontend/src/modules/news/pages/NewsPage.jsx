// NewsPage.jsx  (News)
// "See all" page of the campus news. Everyone reads; the admin can add and delete.

import { useState, useEffect } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { Plus, Newspaper } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import PageHeader from '../../../components/PageHeader';
import LoadingSpinner from '../../../components/LoadingSpinner';
import EmptyState from '../../../components/EmptyState';
import ConfirmModal from '../../../components/ConfirmModal';
import NewsCard from '../components/NewsCard';
import NewsFormModal from '../components/NewsFormModal';
import { getNews, addNews, deleteNews } from '../services/newsService';
import '../news.css';

function NewsPage() {
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const isAdmin = user.role === 'admin';

  const [news, setNews] = useState(null); // null = still loading
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState(null); // the news waiting for "Are you sure?"

  useEffect(() => {
    getNews().then(setNews);
  }, []);

  const handleSave = async (data) => {
    await addNews(data); // the server notifies every student
    setShowForm(false);
    showToast('News published. All students were notified.', 'success');
    setNews(await getNews());
  };

  const handleDelete = async () => {
    await deleteNews(toDelete.id);
    showToast('News deleted.', 'success');
    setNews(await getNews());
  };

  return (
    <>
      <PageHeader
        title="Campus news"
        subtitle="Conferences, research and student life at MedTech-SMU."
        actions={
          isAdmin && (
            <Button variant="primary" onClick={() => setShowForm(true)}>
              <Plus size={20} /> Add news
            </Button>
          )
        }
      />

      {news === null && <LoadingSpinner />}
      {news && news.length === 0 && <EmptyState icon={Newspaper} title="No news yet" />}
      {news && news.length > 0 && (
        <Row xs={1} sm={2} xl={3} className="g-3">
          {news.map((item) => (
            <Col key={item.id}>
              <NewsCard news={item} headingLevel={2} onDelete={isAdmin ? setToDelete : undefined} />
            </Col>
          ))}
        </Row>
      )}

      {showForm && <NewsFormModal onSave={handleSave} onClose={() => setShowForm(false)} />}

      <ConfirmModal
        show={toDelete !== null}
        title="Delete news"
        message={toDelete && `Delete "${toDelete.title}"? Students will no longer see it.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}

export default NewsPage;
