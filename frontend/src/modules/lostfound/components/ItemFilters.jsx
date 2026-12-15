// ItemFilters.jsx
// The filter bar of the Lost & Found page: All / Lost / Found, search, category, place, "My posts".
// The filter values live in the page (LostFoundPage); this component only shows them
// and reports changes. Props:
//   filters  - { type, search, category, place, mine }  ('' = no filter, mine: 'true' or '')
//   onChange - onChange(name, value), e.g. onChange('category', 'keys')

import { useCallback } from 'react';
import { ButtonGroup, Button, Form } from 'react-bootstrap';
import { CATEGORIES, PLACES } from '../constants';
import FilterField from '../../../components/FilterField';
import SearchField from '../../../components/SearchField';

const TYPES = [
  { value: '', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

function ItemFilters({ filters, onChange }) {
  // useCallback: SearchField restarts its 300 ms wait when this function changes
  const handleSearch = useCallback((text) => onChange('search', text), [onChange]);

  return (
    <div className="lf-filters card-surface">
      <div className="lf-filters__row">
        <ButtonGroup aria-label="Item type">
          {TYPES.map((t) => (
            <Button
              key={t.value}
              variant={filters.type === t.value ? 'primary' : 'outline-primary'}
              onClick={() => onChange('type', t.value)}
            >
              {t.label}
            </Button>
          ))}
        </ButtonGroup>

        <Form.Check
          type="switch"
          id="mine-only"
          label="My posts"
          checked={filters.mine === 'true'}
          onChange={(e) => onChange('mine', e.target.checked ? 'true' : '')}
        />
      </div>

      <div className="lf-filters__row">
        <SearchField
          id="lf-search"
          label="Search"
          className="lf-filters__search"
          placeholder="Search title or description…"
          value={filters.search}
          onSearch={handleSearch}
        />

        {/* value "" means "no filter" */}
        <FilterField label="Category" htmlFor="lf-category" className="lf-filters__select">
          <Form.Select
            value={filters.category}
            onChange={(e) => onChange('category', e.target.value)}
            id="lf-category"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Form.Select>
        </FilterField>

        <FilterField label="Place" htmlFor="lf-place" className="lf-filters__select">
          <Form.Select
            value={filters.place}
            onChange={(e) => onChange('place', e.target.value)}
            id="lf-place"
          >
            <option value="">All places</option>
            {PLACES.map((place) => (
              <option key={place} value={place}>
                {place}
              </option>
            ))}
          </Form.Select>
        </FilterField>
      </div>
    </div>
  );
}

export default ItemFilters;
