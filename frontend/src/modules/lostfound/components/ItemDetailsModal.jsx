// ItemDetailsModal.jsx
// Full information about one item: who posted it (name and email to contact them),
// who found it, and who got it back once it's returned.
// The person who posted it also sees: Edit, Mark as returned, Delete.
// Props:
//   item           - the item to show
//   isOwner        - true if the logged-in user posted this item
//   onEdit, onMarkReturned, onDelete - actions (only used when isOwner)
//   onClose        - close the modal

import { Modal, Button } from 'react-bootstrap';
import { Envelope, PencilSquare, CheckCircle, Trash } from 'react-bootstrap-icons';
import StatusBadge from '../../../components/StatusBadge';
import { getCategoryLabel, formatDate } from '../constants';

function ItemDetailsModal({ item, isOwner, onEdit, onMarkReturned, onDelete, onClose }) {
  // The server sends the poster with the item (null if the account was deleted).
  const poster = item.poster;

  const isOpen = item.status === 'open';

  return (
    <Modal show onHide={onClose} centered size="lg">
      <Modal.Header closeButton>
        <Modal.Title className="d-flex align-items-center gap-2 flex-wrap">
          {item.title}
          <StatusBadge status={item.type} boxed />
          <StatusBadge status={item.status} boxed />
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {item.photo && <img src={item.photo} alt={item.title} className="lf-details__photo" />}

        {item.description && <p>{item.description}</p>}

        {/* definition list: label / value pairs */}
        <dl className="lf-details__list">
          <dt>Category</dt>
          <dd>{getCategoryLabel(item.category)}</dd>
          <dt>Place</dt>
          <dd>{item.place}</dd>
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
            {!poster && 'Unknown user'}
            {poster && (
              <>
                {poster.firstName} {poster.lastName}
                <br />
                {/* mailto: opens the user's email app with the address filled in */}
                <a href={`mailto:${poster.email}?subject=${encodeURIComponent('SMU Journey+: ' + item.title)}`}>
                  <Envelope className="me-1" />
                  {poster.email}
                </a>
              </>
            )}
          </dd>
        </dl>
      </Modal.Body>

      {isOwner && (
        <Modal.Footer className="lf-details__actions">
          <Button variant="outline-danger" onClick={onDelete}>
            <Trash className="me-1" /> Delete
          </Button>
          {isOpen && (
            <>
              <Button variant="outline-primary" onClick={onEdit}>
                <PencilSquare className="me-1" /> Edit
              </Button>
              <Button variant="primary" onClick={onMarkReturned}>
                <CheckCircle className="me-1" /> Mark as returned
              </Button>
            </>
          )}
        </Modal.Footer>
      )}
    </Modal>
  );
}

export default ItemDetailsModal;
