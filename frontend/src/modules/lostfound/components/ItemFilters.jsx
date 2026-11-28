// ItemFilters.jsx
// The filter bar of the Lost & Found page: All / Lost / Found, search, category, place, "My posts".
// The filter values live in the page (LostFoundPage); this component only shows them
// and reports changes. Props:
//   filters  - { type, search, category, place, mineOnly }
//   onChange - onChange(name, value), e.g. onChange('category', 'keys')

import { ButtonGroup, Button, Form, InputGroup } from 'react-bootstrap';
import { Search } from 'react-bootstrap-icons';
import { CATEGORIES, PLACES } from '../constants';
import FilterField from '../../../components/FilterField';

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'lost', label: 'Lost' },
  { value: 'found', label: 'Found' },
];

function ItemFilters({ filters, onChange }) {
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
          checked={filters.mineOnly}
          onChange={(e) => onChange('mineOnly', e.target.checked)}
        />
      </div>

      <div className="lf-filters__row">
        <FilterField label="Search" htmlFor="lf-search" className="lf-filters__search">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              id="lf-search"
              placeholder="Search title or description…"
              value={filters.search}
              onChange={(e) => onChange('search', e.target.value)}
            />
          </InputGroup>
        </FilterField>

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
