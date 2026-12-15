// ErrorState.jsx
// Shown when a page could not load its data, instead of an endless spinner.
//   404 (deleted or wrong link) and 403 (not yours): trying again is useless -> back to the dashboard
//   anything else (server down, network...):         a "Try again" button
// Props:
//   error   - the Error from the service (error.message comes from the server, error.status = 404...)
//   onRetry - loads the data again (reload from useLoad)

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { ExclamationTriangle, SignpostSplit, ShieldLock, ArrowClockwise } from 'react-bootstrap-icons';
import EmptyState from './EmptyState';

function ErrorState({ error, onRetry }) {
  const backButton = (
    <Button as={Link} to="/" variant="primary">
      Back to dashboard
    </Button>
  );

  if (error.status === 404 || error.status === 400) {
    // 400 = the id in the address is not a valid id, e.g. /requests/abc
    return <EmptyState icon={SignpostSplit} title="Not found" message="It was deleted, or the link is wrong." action={backButton} />;
  }
  if (error.status === 403) {
    return <EmptyState icon={ShieldLock} title="You can't open this" message={error.message} action={backButton} />;
  }
  return (
    <div role="alert">
      <EmptyState
        icon={ExclamationTriangle}
        title="Could not load this"
        message={error.message}
        action={
          <Button variant="primary" onClick={onRetry}>
            <ArrowClockwise /> Try again
          </Button>
        }
      />
    </div>
  );
}

export default ErrorState;
