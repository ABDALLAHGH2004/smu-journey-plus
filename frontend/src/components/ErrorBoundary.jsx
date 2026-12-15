// ErrorBoundary.jsx
// If a page crashes while it renders (or its file can't be downloaded), shows the error message
// with "Try again" instead of a blank screen. The menu stays usable.
// React only offers this with a class: there is no hook for it. It is the only class of the app.
//   getDerivedStateFromError: called by React with the error; what it returns becomes the state.

import { Component } from 'react';
import ErrorState from './ErrorState';

class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    const error = { message: 'Something went wrong on this page.' };
    return <ErrorState error={error} onRetry={() => window.location.reload()} />;
  }
}

export default ErrorBoundary;
