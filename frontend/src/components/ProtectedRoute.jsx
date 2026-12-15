// ProtectedRoute.jsx
// Wraps pages that need a logged-in user.
//  - not logged in            -> redirect to /login (we remember the page they asked for)
//  - logged in, wrong role    -> redirect to the dashboard, with a toast that says why
//  - logged in, right role    -> show the page
//
// <ProtectedRoute allowedRoles={['admin']}> <AdminDashboardPage /> </ProtectedRoute>
// If allowedRoles is not given, every logged-in user can see the page.

import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import LoadingSpinner from './LoadingSpinner';

// Sends the user to the dashboard and explains why.
// The toast is in an effect: a component may not change another one while it renders.
function WrongRole({ allowedRoles }) {
  const { showToast } = useNotifications();
  useEffect(() => {
    showToast(`You don't have access to that page. It is for: ${allowedRoles.join(', ')}.`, 'warning');
  }, [showToast, allowedRoles]);
  return <Navigate to="/" replace />;
}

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
    return <WrongRole allowedRoles={allowedRoles} />;
  }

  return children;
}

export default ProtectedRoute;
