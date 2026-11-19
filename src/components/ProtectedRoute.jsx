// ProtectedRoute.jsx
// Wraps pages that need a logged-in user.
//  - not logged in            -> redirect to /login
//  - logged in, wrong role    -> "You don't have access" message
//  - logged in, right role    -> show the page
//
// <ProtectedRoute allowedRoles={['admin']}> <AdminDashboardPage /> </ProtectedRoute>
// If allowedRoles is not given, every logged-in user can see the page.

import { Navigate, Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { ShieldLock } from 'react-bootstrap-icons';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';
import EmptyState from './EmptyState';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, hasRole } = useAuth();

  // Still checking for a saved session: wait instead of redirecting.
  if (loading) {
    return <LoadingSpinner fullPage />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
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
