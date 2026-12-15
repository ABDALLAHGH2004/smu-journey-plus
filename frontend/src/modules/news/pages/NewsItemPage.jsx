// NewsItemPage.jsx  (News, /news/:id)
// One news item with its full text. The admin can edit or delete it.

import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { PencilSquare, Trash } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import BackLink from '../../../components/BackLink';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import ConfirmModal from '../../../components/ConfirmModal';
import { getNewsItem, updateNews, deleteNews, formatNewsDate } from '../services/newsService';
import { categoryLabel } from '../constants';
import NewsFormModal from '../components/NewsFormModal';
import '../news.css';

function NewsItemPage() {
  const { id } = useParams(); // the ":id" of the address /news/:id
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useNotifications();
  const [dialog, setDialog] = useState(''); // 'edit', 'delete' or '' (none)

  const load = useCallback(() => getNewsItem(id), [id]);
  const { data: news, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!news) return <LoadingSpinner />;

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleEdit = async (data) => {
    await updateNews(news.id, data);
    showToast('News updated.', 'success');
    setDialog('');
    reload();
  };

  const handleDelete = async () => {
    await deleteNews(news.id);
    showToast('News deleted.', 'success');
    navigate('/news', { replace: true }); // this page no longer exists
  };

  return (
    <>
      <BackLink to="/news">All news</BackLink>
      <PageHeader
        title={news.title}
        subtitle={`${categoryLabel(news.category)} · ${formatNewsDate(news)}`}
        actions={
          user.role === 'admin' && (
            <>
              <Button variant="primary" onClick={() => setDialog('edit')}>
                <PencilSquare /> Edit
              </Button>
              <Button variant="outline-danger" onClick={() => setDialog('delete')}>
                <Trash /> Delete
              </Button>
            </>
          )
        }
      />

      <article className="card-surface news-article">
        <p className="news-article__summary">{news.summary}</p>
        {news.body && <p className="news-article__body">{news.body}</p>}
      </article>

      {dialog === 'edit' && <NewsFormModal news={news} onSave={handleEdit} onClose={() => setDialog('')} />}
      <ConfirmModal
        show={dialog === 'delete'}
        title="Delete news"
        message={`Delete "${news.title}"? Students will no longer see it.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDialog('')}
      />
    </>
  );
}

export default NewsItemPage;
