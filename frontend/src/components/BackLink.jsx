// BackLink.jsx
// "← All requests" at the top of a details page.
// If the user came from a page of the app, it goes back there (same filters, same page number).
// If they opened the link directly (bell, email, new tab), it goes to the list.
// Props:
//   to       - the list page, e.g. "/requests"
//   children - the text

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'react-bootstrap-icons';

function BackLink({ to, children }) {
  const navigate = useNavigate();
  // React Router gives the key "default" to the very first page opened: nothing to go back to.
  const openedDirectly = useLocation().key === 'default';

  const handleClick = (event) => {
    if (openedDirectly) return; // a normal link to the list
    event.preventDefault();
    navigate(-1); // like the browser's Back button
  };

  return (
    <Link to={to} className="back-link" onClick={handleClick}>
      <ArrowLeft aria-hidden="true" /> {children}
    </Link>
  );
}

export default BackLink;
