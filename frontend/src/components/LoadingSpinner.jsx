// LoadingSpinner.jsx
// Shown while a service call is running.
// <LoadingSpinner />                 -> inside a page
// <LoadingSpinner fullPage />        -> centered on the whole screen
// <LoadingSpinner text="Saving..." />

import { Spinner } from 'react-bootstrap';

function LoadingSpinner({ text = 'Loading...', fullPage = false }) {
  return (
    <div className={`loading-spinner ${fullPage ? 'loading-spinner--full' : ''}`}>
      <Spinner animation="border" role="status" className="text-accent" />
      <span className="text-muted-custom">{text}</span>
    </div>
  );
}

export default LoadingSpinner;
