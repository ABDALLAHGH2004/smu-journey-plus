// ItemFilters.jsx
// The filter bar of the Lost & Found page: All / Lost / Found, search, category, place, "My posts".
// The filter values live in the page (LostFoundPage); this component only shows them
// and reports changes. Props:
//   filters  - { type, search, category, place, mineOnly }
//   onChange - onChange(name, value), e.g. onChange('category', 'keys')

import { ButtonGroup, Button, Form, InputGroup } from 'react-bootstrap';
import { Search } from 'react-bootstrap-icons';
import { CATEGORIES, PLACES } from '../constants';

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
        <InputGroup className="lf-filters__search">
          <InputGroup.Text>
            <Search />
          </InputGroup.Text>
          <Form.Control
            placeholder="Search title or description…"
            value={filters.search}
            onChange={(e) => onChange('search', e.target.value)}
            aria-label="Search"
          />
        </InputGroup>

        {/* value "" means "no filter" */}
        <Form.Select
          className="lf-filters__select"
          value={filters.category}
          onChange={(e) => onChange('category', e.target.value)}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Form.Select>

        <Form.Select
          className="lf-filters__select"
          value={filters.place}
          onChange={(e) => onChange('place', e.target.value)}
          aria-label="Place"
        >
          <option value="">All places</option>
          {PLACES.map((place) => (
            <option key={place} value={place}>
              {place}
            </option>
          ))}
        </Form.Select>
      </div>
    </div>
  );
}

export default ItemFilters;
