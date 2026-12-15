// ProtectedRoute.jsx
// Wraps pages that need a logged-in user.
//  - not logged in            -> redirect to /login (we remember the page they asked for)
//  - logged in, wrong role    -> "You don't have access" message
//  - logged in, right role    -> show the page
//
// <ProtectedRoute allowedRoles={['admin']}> <AdminDashboardPage /> </ProtectedRoute>
// If allowedRoles is not given, every logged-in user can see the page.

import { Navigate, Link, useLocation } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { ShieldLock } from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, hasRole } = useAuth();
  const location = useLocation();

  // Still checking for a saved session: wait instead of redirecting.
  if (loading) {
    return <LoadingSpinner fullPage />;
  }

  if (!user) {
    // state travels with the navigation (not in the URL): LoginPage reads it after the login
    // to come back to this page instead of always landing on the dashboard.
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !hasRole(...allowedRoles)) {
    return (
      <EmptyState
        icon={ShieldLock}
        title="You don't have access to this page"
        message={`This page is for: ${allowedRoles.join(', ')}. You are logged in as ${user.role}.`}
        action={
          <Button as={Link} to="/" variant="primary">
            Back to dashboard
          </Button>
        }
      />
    );
  }

  return children;
}

export default ProtectedRoute;
