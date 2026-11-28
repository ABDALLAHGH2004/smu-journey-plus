// LostFoundPage.jsx  (Module 1 – Lost & Found)
// Everyone can see and post lost / found items. The person who posted an item can edit it,
// mark it as returned (saying who found it / who got it back) or delete it.
// The filters are applied by the SERVER (GET /api/lost-items?type=...&search=...).
//
// State in this page:
//   items        - the items matching the filters (from the service)
//   filters      - what the user chose in the filter bar
//   selectedItem - the item open in the details modal (null = closed)
//   showForm / editingItem - the post/edit form (editingItem null = new item)
//   itemToReturn - the item in the "Mark as returned" modal (null = closed)
//   itemToDelete - the item waiting for "Are you sure?" (null = no confirm open)

import { useState, useEffect, useCallback } from 'react';
import { Row, Col, Button } from 'react-bootstrap';
import { PlusLg, Search } from 'react-bootstrap-icons';
import { useAuth } from '../../../context/AuthContext';
import { useNotifications } from '../../../context/NotificationContext';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';
import LoadingSpinner from '../../../components/LoadingSpinner';
import ConfirmModal from '../../../components/ConfirmModal';
import { getItems, createItem, updateItem, markReturned, deleteItem } from '../services/lostFoundService';
import ItemFilters from '../components/ItemFilters';
import ItemCard from '../components/ItemCard';
import ItemFormModal from '../components/ItemFormModal';
import ItemDetailsModal from '../components/ItemDetailsModal';
import ReturnItemModal from '../components/ReturnItemModal';
import '../lostfound.css';

const EMPTY_FILTERS = { type: 'all', search: '', category: '', place: '', mineOnly: false };

function LostFoundPage() {
  const { user } = useAuth();
  const { showToast } = useNotifications();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemToReturn, setItemToReturn] = useState(null);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Load the items when the page opens AND every time a filter changes.
  // The search box changes at every key press: we wait 300 ms after the last key before
  // asking the server (setTimeout), and the cleanup cancels the previous wait (clearTimeout).
  // So typing "backpack" sends 1 request, not 8.
  useEffect(() => {
    const timer = setTimeout(() => {
      getItems(filters)
        .then((list) => {
          setItems(list);
          setLoadError('');
        })
        .catch((error) => setLoadError(error.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  // Reload after a change (post, edit, delete...), with the current filters.
  const reloadItems = useCallback(async () => {
    setItems(await getItems(filters));
  }, [filters]);

  // Are any filters on? (to choose the empty-state message)
  const hasFilters =
    filters.type !== 'all' || filters.search.trim() !== '' || filters.category !== '' || filters.place !== '' || filters.mineOnly;

  // Change one filter, keep the others.
  const handleFilterChange = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  // ---------- Actions ----------
  const openNewForm = () => {
    setEditingItem(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingItem(null);
  };

  // Called by ItemFormModal. If the service throws, the form shows the error.
  const handleSave = async (data) => {
    if (editingItem) {
      await updateItem(editingItem.id, data);
      showToast('Item updated.', 'success');
    } else {
      await createItem(data);
      showToast('Item posted!', 'success');
    }
    closeForm();
    reloadItems();
  };

  // From the details modal -> open the form with this item.
  const handleEdit = () => {
    setEditingItem(selectedItem);
    setSelectedItem(null);
    setShowForm(true);
  };

  // From the details modal -> open "Mark as returned" (it asks who found it / who got it back).
  const handleMarkReturnedRequest = () => {
    setItemToReturn(selectedItem);
    setSelectedItem(null);
  };

  // Called by ReturnItemModal with { finder } or { returnedTo }. Errors are shown in the modal.
  const handleMarkReturned = async (people) => {
    const item = itemToReturn;
    await markReturned(item.id, people);
    showToast(`"${item.title}" marked as returned.`, 'success');
    setItemToReturn(null);
    reloadItems();
  };

  // From the details modal -> ask "Are you sure?"
  const handleDeleteRequest = () => {
    setItemToDelete(selectedItem);
    setSelectedItem(null);
  };

  // "Yes, delete" in the ConfirmModal
  const handleDeleteConfirm = async () => {
    const item = itemToDelete;
    try {
      await deleteItem(item.id);
      showToast(`"${item.title}" deleted.`, 'success');
      reloadItems();
    } catch (error) {
      showToast(error.message, 'danger');
    }
  };

  return (
    <>
      <PageHeader
        title="Lost & Found"
        subtitle="Lost something on campus? Found something? Post it here."
        actions={
          <Button variant="primary" onClick={openNewForm}>
            <PlusLg className="me-1" /> Post an item
          </Button>
        }
      />

      <ItemFilters filters={filters} onChange={handleFilterChange} />

      {loading && <LoadingSpinner />}

      {loadError && <EmptyState icon={Search} title="Could not load the items" message={loadError} />}

      {!loading && !loadError && items.length === 0 && (
        <EmptyState
          icon={Search}
          title="No items found"
          message={hasFilters ? 'Try changing the filters.' : 'Nothing has been posted yet. Be the first!'}
          action={
            hasFilters && (
              <Button variant="outline-primary" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear filters
              </Button>
            )
          }
        />
      )}

      {!loading && items.length > 0 && (
        <>
          <p className="text-muted-custom small mb-2">
            {items.length} item{items.length > 1 ? 's' : ''}
          </p>
          {/* 1 card per row on phones, 2 on tablets, 3 on desktop */}
          <Row xs={1} sm={2} xl={3} className="g-3">
            {items.map((item) => (
              <Col key={item.id}>
                <ItemCard item={item} onClick={() => setSelectedItem(item)} />
              </Col>
            ))}
          </Row>
        </>
      )}

      {/* Modals: rendered only when open, so their state starts fresh each time */}
      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          isOwner={selectedItem.postedBy === user.id}
          onEdit={handleEdit}
          onMarkReturned={handleMarkReturnedRequest}
          onDelete={handleDeleteRequest}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {showForm && <ItemFormModal item={editingItem} onSave={handleSave} onClose={closeForm} />}

      {itemToReturn && (
        <ReturnItemModal item={itemToReturn} onConfirm={handleMarkReturned} onClose={() => setItemToReturn(null)} />
      )}

      <ConfirmModal
        show={itemToDelete !== null}
        title="Delete item"
        message={itemToDelete && `Delete "${itemToDelete.title}"? This cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        onConfirm={handleDeleteConfirm}
        onClose={() => setItemToDelete(null)}
      />
    </>
  );
}

export default LostFoundPage;
