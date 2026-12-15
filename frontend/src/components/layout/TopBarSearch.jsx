// TopBarSearch.jsx
// Search box of the top bar: finds pages, courses, rooms and professors and opens the right page.
// Example: typing "cs331" shows "CS331 · Database Management Systems" -> opens the calculator.
// Only results the user's role can open are shown.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import { ALL_LINKS, rolesFor } from '../../config/navigation';
import { getMyCourses, getTeachingCourses } from '../../services/courseService';
import { getUsersByRole } from '../../services/userService';
import { getRooms } from '../../modules/bookings/services/roomService';

// Everything we can search: [{ text, kind, path }]
async function loadSearchItems(user) {
  const [rooms, professors] = await Promise.all([getRooms(), getUsersByRole('professor')]);

  let courses = [];
  if (user.role === 'student') {
    courses = (await getMyCourses()).map((c) => ({ text: `${c.code} · ${c.name}`, kind: 'Course', path: '/calculator' }));
  }
  if (user.role === 'professor') {
    courses = (await getTeachingCourses()).map((c) => ({ text: `${c.code} · ${c.name}`, kind: 'Course', path: '/my-courses' }));
  }

  return [
    ...ALL_LINKS.map((link) => ({ text: link.label, kind: 'Page', path: link.path })),
    ...courses,
    ...rooms.map((r) => ({ text: `${r.name} · ${r.building}`, kind: 'Room', path: '/rooms' })),
    ...professors.map((p) => ({ text: `${p.firstName} ${p.lastName}`, kind: 'Professor', path: `/professors/${p.id}` })),
  ];
}

function TopBarSearch() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState(null); // null = not loaded yet
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // index of the highlighted result (arrow keys)

  // The lists are loaded the first time the user clicks in the search box, not on every page.
  const handleFocus = async () => {
    setOpen(true);
    if (items) return; // already loaded
    try {
      setItems(await loadSearchItems(user));
    } catch {
      setItems(null); // the server did not answer: the next click tries again
    }
  };

  // Results: text contains the query (not case sensitive) AND the user's role can open the page.
  const text = query.trim().toLowerCase();
  const results = text && items
    ? items.filter((item) => item.text.toLowerCase().includes(text) && hasRole(...rolesFor(item.path))).slice(0, 8)
    : [];

  const choose = (item) => {
    navigate(item.path);
    setQuery('');
    setOpen(false);
  };

  // Arrow keys move in the list, Enter opens, Escape closes.
  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === 'Enter' && results[active]) {
      choose(results[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="search" role="search">
      <Search className="search__icon" aria-hidden="true" />
      <input
        type="search"
        className="form-control search__input"
        placeholder="Search courses, rooms, professors…"
        aria-label="Search courses, rooms, professors and pages"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={handleFocus}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
      />

      {open && text && (
        <ul className="search__results">
          {results.length === 0 && <li className="search__empty">{items ? `No results for "${query}"` : 'Loading…'}</li>}
          {results.map((item, index) => (
            <li key={`${item.kind}-${item.text}`}>
              {/* onMouseDown + preventDefault: choose before the input loses focus (onBlur closes the list) */}
              <button
                type="button"
                className={`search__result ${index === active ? 'search__result--active' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(item);
                }}
              >
                <span>{item.text}</span>
                <span className="search__result-kind">{item.kind}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default TopBarSearch;
