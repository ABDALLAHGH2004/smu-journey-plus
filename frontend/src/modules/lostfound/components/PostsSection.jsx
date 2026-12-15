// PostsSection.jsx
// Admin: moderation of the Lost & Found posts, one page at a time, with a delete button.
// Props:
//   onChange - called after a change (the numbers at the top of the page must follow)

import { useState, useCallback } from 'react';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import EmptyState from '../../../components/EmptyState';
import ConfirmModal from '../../../components/ConfirmModal';
import PageNav from '../../../components/PageNav';
import { getItems, deleteItem } from '../services/lostFoundService';
import PostsModerationTable from './PostsModerationTable';

function PostsSection({ onChange }) {
  const { showToast } = useNotifications();
  const [page, setPage] = useState(1);
  const load = useCallback(() => getItems({ page, limit: 10 }), [page]);
  const { data: result, error, reload } = useLoad(load);
  const [toDelete, setToDelete] = useState(null);

  // The SERVER notifies the poster. If it refuses, the dialog shows its message.
  const handleDelete = async () => {
    await deleteItem(toDelete.id);
    showToast(`"${toDelete.title}" deleted.`, 'success');
    reload();
    onChange();
  };

  return (
    <section className="lf-section card-surface">
      <h2 className="lf-section__title">Lost & Found posts{result && ` (${result.total})`}</h2>

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}
      {!error && result && result.total === 0 && <EmptyState title="No posts yet" />}
      {!error && result && result.total > 0 && (
        <>
          <PostsModerationTable items={result.items} onDelete={setToDelete} />
          <PageNav result={result} onChange={setPage} label="posts" />
        </>
      )}

      <ConfirmModal
        show={toDelete !== null}
        title="Delete post"
        message={toDelete && `Delete "${toDelete.title}"? The poster will be notified.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </section>
  );
}

export default PostsSection;
