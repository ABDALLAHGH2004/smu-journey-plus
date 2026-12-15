// PageNav.jsx
// "Previous · Page 2 of 5 · Next" under a long list. The server sends one page at a time
// (backend/utils/paginate.js). Nothing is shown when everything fits on one page.
// Props:
//   result   - what the server sent: { page, pages, total }
//   onChange - onChange(newPage)
//   label    - what the list contains, for screen readers: "requests"

import { Button } from 'react-bootstrap';
import { ChevronLeft, ChevronRight } from 'react-bootstrap-icons';

function PageNav({ result, onChange, label }) {
  const { page, pages } = result;
  if (pages <= 1) return null;

  // Go to another page, and back to the top of the list (the buttons are under it).
  const goTo = (event, newPage) => {
    event.currentTarget.closest('nav').parentElement.scrollIntoView({ block: 'start' });
    onChange(newPage);
  };

  return (
    <nav className="page-nav" aria-label={`Pages of ${label}`}>
      <Button variant="outline-secondary" disabled={page === 1} onClick={(e) => goTo(e, page - 1)}>
        <ChevronLeft aria-hidden="true" /> Previous
      </Button>
      {/* aria-live: screen readers announce the new page number */}
      <span aria-live="polite">
        Page {page} of {pages}
      </span>
      <Button variant="outline-secondary" disabled={page === pages} onClick={(e) => goTo(e, page + 1)}>
        Next <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}

export default PageNav;
