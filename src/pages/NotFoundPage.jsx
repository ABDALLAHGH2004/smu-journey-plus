// NotFoundPage.jsx
// Shown for any URL that doesn't match a route.

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { SignpostSplit } from 'react-bootstrap-icons';
import EmptyState from '../components/EmptyState';

function NotFoundPage() {
  return (
    <div className="not-found-page">
      <EmptyState
        icon={SignpostSplit}
        title="Page not found"
        message="The page you are looking for doesn't exist."
        action={
          <Button as={Link} to="/" variant="primary">
            Back to dashboard
          </Button>
        }
      />
    </div>
  );
}

export default NotFoundPage;
