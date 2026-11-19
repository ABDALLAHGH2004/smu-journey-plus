// LostFoundPage.jsx  (Module 1 – Lost & Found)
// Everyone can see and post lost / found items. The person who posted an item can edit it,
// mark it as returned or delete it.
//
// State in this page:
//   items        - all items from the service
//   filters      - what the user chose in the filter bar
//   selectedItem - the item open in the details modal (null = closed)
//   showForm / editingItem - the post/edit form (editingItem null = new item)
//   itemToDelete - the item waiting for "Are you sure?" (null = no confirm open)

import { useState, useEffect, useMemo, useCallback } from 'react';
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
  const [itemToDelete, setItemToDelete] = useState(null);

  // Load the items when the page opens.
  useEffect(() => {
    getItems().then((list) => {
      setItems(list);
      setLoading(false);
    });
  }, []);

  // Reload after a change (post, edit, delete...).
  const reloadItems = useCallback(async () => {
    setItems(await getItems());
  }, []);

  // Change one filter, keep the others.
  const handleFilterChange = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  };

  // The list actually shown. useMemo: only recomputed when items or filters change.
  // The service already sorts items (open first, newest first), and filter() keeps that order.
  const visibleItems = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return items.filter((item) => {
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.place && item.place !== filters.place) return false;
      if (filters.mineOnly && item.postedBy !== user.id) return false;
      if (search) {
        const text = `${item.title} ${item.description}`.toLowerCase();
        if (!text.includes(search)) return false;
      }
      return true;
    });
  }, [items, filters, user.id]);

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
      await createItem(data, user.id);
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

  const handleMarkReturned = async () => {
    const item = selectedItem;
    setSelectedItem(null);
    try {
      await markReturned(item.id);
      showToast(`"${item.title}" marked as returned.`, 'success');
      reloadItems();
    } catch (error) {
      showToast(error.message, 'danger');
    }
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

      {!loading && visibleItems.length === 0 && (
        <EmptyState
          icon={Search}
          title="No items found"
          message={items.length === 0 ? 'Nothing has been posted yet.' : 'Try changing the filters.'}
          action={
            items.length > 0 && (
              <Button variant="outline-primary" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear filters
              </Button>
            )
          }
        />
      )}

      {!loading && visibleItems.length > 0 && (
        <>
          <p className="text-muted-custom small mb-2">
            {visibleItems.length} item{visibleItems.length > 1 ? 's' : ''}
          </p>
          {/* 1 card per row on phones, 2 on tablets, 3 on desktop */}
          <Row xs={1} sm={2} xl={3} className="g-3">
            {visibleItems.map((item) => (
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
          onMarkReturned={handleMarkReturned}
          onDelete={handleDeleteRequest}
          onClose={() => setSelectedItem(null)}
        />
      )}

      {showForm && <ItemFormModal item={editingItem} onSave={handleSave} onClose={closeForm} />}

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
