// TopBar.jsx
// The bar at the top of every page: menu button (mobile only), role and program
// of the logged-in user, notification bell and user menu.
// (The page title is not repeated here: each page already shows it with PageHeader.)
// Props:
//   onMenuClick - opens the mobile sidebar

import { useState } from 'react';
import { Dropdown, Badge, Button } from 'react-bootstrap';
import { List, Bell, PersonCircle, BoxArrowRight, ArrowCounterclockwise } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { resetDemoData } from '../../services/seed';
import ConfirmModal from '../ConfirmModal';

// Text shown for each role.
const ROLE_LABELS = { student: 'Student', professor: 'Professor', admin: 'Administrator' };

// "Student · Computer Systems Engineering", "Professor · Computer Science"...
// Students have a program, professors a department, the admin has neither.
function roleText(user) {
  const detail = user.program || user.department || 'University administration';
  return `${ROLE_LABELS[user.role]} · ${detail}`;
}

// "2026-11-19T10:00:00Z" -> "19 Nov, 10:00"
function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TopBar({ onMenuClick }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, showToast } = useNotifications();
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // No navigate() needed: once the user is null, ProtectedRoute sends us to /login.
  const handleLogout = async () => {
    await logout();
  };

  const handleReset = async () => {
    resetDemoData();
    await logout();
    showToast('Demo data was reset. Please log in again.', 'info');
  };

  return (
    <header className="topbar">
      <div className="topbar__left">
        {/* d-md-none: only visible on small screens */}
        <Button variant="link" className="topbar__icon-btn d-md-none" onClick={onMenuClick} aria-label="Open menu">
          <List size={26} />
        </Button>
        <p className="topbar__role">{roleText(user)}</p>
      </div>

      <div className="d-flex align-items-center gap-2">
        {/* ---------- Notification bell ---------- */}
        <Dropdown align="end">
          <Dropdown.Toggle as="button" className="topbar__icon-btn no-caret" aria-label="Notifications">
            <Bell size={22} />
            {unreadCount > 0 && (
              <Badge bg="danger" pill className="topbar__badge">
                {unreadCount}
              </Badge>
            )}
          </Dropdown.Toggle>

          <Dropdown.Menu className="notif-menu">
            <div className="notif-menu__header">
              <strong>Notifications</strong>
              {unreadCount > 0 && (
                <Button variant="link" size="sm" className="p-0" onClick={markAllAsRead}>
                  Mark all as read
                </Button>
              )}
            </div>

            {notifications.length === 0 && <div className="notif-menu__empty">No notifications</div>}

            {notifications.map((n) => (
              <Dropdown.Item
                key={n.id}
                as="div"
                className={`notif-item ${n.read ? '' : 'notif-item--unread'}`}
                onClick={() => !n.read && markAsRead(n.id)}
              >
                <div className="notif-item__title">{n.title}</div>
                <div className="notif-item__message">{n.message}</div>
                <div className="notif-item__date">{formatDate(n.date)}</div>
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>

        {/* ---------- User menu ---------- */}
        <Dropdown align="end">
          <Dropdown.Toggle as="button" className="topbar__user">
            <PersonCircle size={26} />
            {/* the name is hidden on very small screens to save space */}
            <span className="d-none d-sm-inline">{user.firstName}</span>
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Header>
              <div className="fw-semibold">
                {user.firstName} {user.lastName}
              </div>
              <div className="small">{user.email}</div>
              <Badge bg="info" className="mt-1 text-capitalize">
                {user.role}
              </Badge>
            </Dropdown.Header>
            <Dropdown.Divider />
            <Dropdown.Item onClick={() => setShowResetConfirm(true)}>
              <ArrowCounterclockwise className="me-2" />
              Reset demo data
            </Dropdown.Item>
            <Dropdown.Item onClick={handleLogout} className="text-danger-custom">
              <BoxArrowRight className="me-2" />
              Log out
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown>
      </div>

      <ConfirmModal
        show={showResetConfirm}
        title="Reset demo data"
        message="This erases all changes and reloads the original fake data. You will be logged out."
        confirmText="Reset"
        variant="danger"
        onConfirm={handleReset}
        onClose={() => setShowResetConfirm(false)}
      />
    </header>
  );
}

export default TopBar;
