// LostFoundPage.jsx  (Module 1 – Lost & Found)
// The board: everyone can see and post lost / found items. A card opens the item's page
// (/lost-found/:id), where its owner can edit it, mark it returned or delete it.
// The filters are in the address (useUrlFilters) and applied by the SERVER
// (GET /api/lost-items?type=...&search=...).

import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Row, Col, Button } from 'react-bootstrap';
import { PlusLg, Search } from 'react-bootstrap-icons';
import { useNotifications } from '../../../context/NotificationContext';
import { useLoad } from '../../../hooks/useLoad';
import { useUrlFilters } from '../../../hooks/useUrlFilters';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';
import ErrorState from '../../../components/ErrorState';
import PageNav from '../../../components/PageNav';
import LoadingSpinner from '../../../components/LoadingSpinner';
import { getItems, createItem } from '../services/lostFoundService';
import ItemFilters from '../components/ItemFilters';
import ItemCard from '../components/ItemCard';
import ItemFormModal from '../components/ItemFormModal';
import '../lostfound.css';

// '' = this filter is off. All texts, because they live in the address (?search=bag&page=2).
const DEFAULT_FILTERS = { type: '', search: '', category: '', place: '', mine: '', page: '1' };

function LostFoundPage() {
  const { showToast } = useNotifications();
  const navigate = useNavigate();
  const { filters, setFilter, resetFilters } = useUrlFilters(DEFAULT_FILTERS);
  const [showForm, setShowForm] = useState(false);

  // Load one page of items when the page opens AND every time a filter or the page number changes.
  const load = useCallback(() => getItems(filters), [filters]);
  const { data: result, error, reload } = useLoad(load);

  // Are any filters on? (to choose the empty-state message)
  const hasFilters = ['type', 'search', 'category', 'place', 'mine'].some((name) => filters[name] !== '');

  // Called by ItemFormModal. If the server refuses, the form shows its message.
  const handleCreate = async (data) => {
    const item = await createItem(data);
    showToast('Item posted!', 'success');
    navigate(`/lost-found/${item.id}`); // show the new post
  };

  return (
    <>
      <PageHeader
        title="Lost & Found"
        subtitle="Lost something on campus? Found something? Post it here."
        actions={
          <Button variant="primary" onClick={() => setShowForm(true)}>
            <PlusLg className="me-1" /> Post an item
          </Button>
        }
      />

      <ItemFilters filters={filters} onChange={setFilter} />

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !result && <LoadingSpinner />}

      {!error && result && result.total === 0 && (
        <EmptyState
          icon={Search}
          title="No items found"
          message={hasFilters ? 'Try changing the filters.' : 'Nothing has been posted yet. Be the first!'}
          action={
            hasFilters && (
              <Button variant="outline-primary" onClick={resetFilters}>
                Clear filters
              </Button>
            )
          }
        />
      )}

      {!error && result && result.total > 0 && (
        <>
          <p className="text-muted-custom small mb-2">
            {result.total} item{result.total > 1 ? 's' : ''}
          </p>
          {/* 1 card per row on phones, 2 on tablets, 3 on desktop */}
          <Row xs={1} sm={2} xl={3} className="g-3">
            {result.items.map((item) => (
              <Col key={item.id}>
                <ItemCard item={item} />
              </Col>
            ))}
          </Row>
          <PageNav result={result} onChange={(page) => setFilter('page', String(page))} label="items" />
        </>
      )}

      {/* Created only when open, so the form starts empty each time */}
      {showForm && <ItemFormModal item={null} onSave={handleCreate} onClose={() => setShowForm(false)} />}
    </>
  );
}

export default LostFoundPage;
