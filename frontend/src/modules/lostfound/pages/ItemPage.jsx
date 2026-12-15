// ItemPage.jsx  (Module 1 – Lost & Found, /lost-found/:id)
// One item: photo, description, who posted it (with their email to contact them), who found it,
// who got it back. The person who posted it can edit it, mark it returned or delete it;
// an admin can delete it. It has its own address, so a notification or an email can link to it.

import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import { Envelope, PencilSquare, CheckCircle, Trash } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import PageHeader from '../../../components/PageHeader';
import BackLink from '../../../components/BackLink';
import StatusBadge from '../../../components/StatusBadge';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ErrorState from '../../../components/ErrorState';
import ConfirmModal from '../../../components/ConfirmModal';
import { getItem, updateItem, markReturned, deleteItem } from '../services/lostFoundService';
import { getCategoryLabel } from '../constants';
import { formatDate } from '../../../utils/dates';
import ItemFormModal from '../components/ItemFormModal';
import ReturnItemModal from '../components/ReturnItemModal';
import '../lostfound.css';

function ItemPage() {
  const { id } = useParams(); // the ":id" of the address /lost-found/:id
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useNotifications();
  // Which dialog is open: 'edit', 'return', 'delete' or '' (none)
  const [dialog, setDialog] = useState('');

  const load = useCallback(() => getItem(id), [id]);
  const { data: item, error, reload } = useLoad(load);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!item) return <LoadingSpinner />;

  const isOwner = item.postedBy === user.id;
  const isOpen = item.status === 'open';
  const canDelete = isOwner || user.role === 'admin'; // the server checks it again

  // ---------- Actions (if the server refuses, the dialog shows its message) ----------
  const handleSave = async (data) => {
    await updateItem(item.id, data);
    showToast('Item updated.', 'success');
    setDialog('');
    reload();
  };

  const handleReturn = async (people) => {
    await markReturned(item.id, people);
    showToast(`"${item.title}" marked as returned.`, 'success');
    setDialog('');
    reload();
  };

  const handleDelete = async () => {
    await deleteItem(item.id);
    showToast(`"${item.title}" deleted.`, 'success');
    navigate('/lost-found', { replace: true }); // this page no longer exists
  };

  return (
    <>
      <BackLink to="/lost-found">All items</BackLink>
      <PageHeader
        title={item.title}
        subtitle={`${getCategoryLabel(item.category)} · ${item.place}`}
        actions={
          <>
            {isOwner && isOpen && (
              <>
                <Button variant="primary" onClick={() => setDialog('return')}>
                  <CheckCircle /> Mark as returned
                </Button>
                <Button variant="outline-primary" onClick={() => setDialog('edit')}>
                  <PencilSquare /> Edit
                </Button>
              </>
            )}
            {canDelete && (
              <Button variant="outline-danger" onClick={() => setDialog('delete')}>
                <Trash /> Delete
              </Button>
            )}
          </>
        }
      />

      <div className="card-surface">
        {/* Photo on the left, details on the right; one above the other on phones */}
        <Row className="g-4">
          {item.photo && (
            <Col lg={5}>
              <img src={item.photo} alt={item.title} className="lf-details__photo" />
            </Col>
          )}
          <Col lg={item.photo ? 7 : 12}>
            <div className="details-pills">
              <StatusBadge status={item.type} boxed />
              <StatusBadge status={item.status} boxed />
            </div>

            {item.description && <p>{item.description}</p>}

            {/* definition list: label / value pairs */}
            <dl className="details-list">
              <dt>{item.type === 'lost' ? 'Lost on' : 'Found on'}</dt>
              <dd>{formatDate(item.date)}</dd>
              <dt>Posted on</dt>
              <dd>{formatDate(item.createdAt)}</dd>
              <dt>Found by</dt>
              <dd>{item.finderName || <span className="text-muted-custom">Not found yet</span>}</dd>
              {item.returnedAt && (
                <>
                  <dt>Returned to</dt>
                  <dd>{item.returnedToName || '—'}</dd>
                  <dt>Returned on</dt>
                  <dd>{formatDate(item.returnedAt)}</dd>
                </>
              )}
              <dt>Posted by</dt>
              <dd>
                {/* poster: null if the account was deleted */}
                {!item.poster && 'Unknown user'}
                {item.poster && (
                  <>
                    {item.poster.firstName} {item.poster.lastName}
                    <br />
                    {/* mailto: opens the user's email app with the address filled in */}
                    <a href={`mailto:${item.poster.email}?subject=${encodeURIComponent('SMU Journey+: ' + item.title)}`}>
                      <Envelope className="me-1" />
                      {item.poster.email}
                    </a>
                  </>
                )}
              </dd>
            </dl>
          </Col>
        </Row>
      </div>

      {/* Dialogs: created only when open, so their fields start fresh each time */}
      {dialog === 'edit' && <ItemFormModal item={item} onSave={handleSave} onClose={() => setDialog('')} />}
      {dialog === 'return' && <ReturnItemModal item={item} onConfirm={handleReturn} onClose={() => setDialog('')} />}
      <ConfirmModal
        show={dialog === 'delete'}
        title="Delete item"
        message={`Delete "${item.title}"? This cannot be undone.${isOwner ? '' : ' The person who posted it will be notified.'}`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDialog('')}
      />
    </>
  );
}

export default ItemPage;
