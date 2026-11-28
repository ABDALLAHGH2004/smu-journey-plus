// TopBar.jsx
// The bar at the top of every page.
//   Desktop: search box on the left; bell and user button (initials, name, role) on the right.
//   Phone:   dark bar with the logo on the left; bell and initials on the right
//            (the menu is in the bottom bar, see BottomNav).
// (The page title is not repeated here: each page already shows it with PageHeader.)

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Dropdown, Button } from 'react-bootstrap';
import { Bell, BoxArrowRight, ArrowCounterclockwise } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { resetDemoData } from '../../services/seed';
import ConfirmModal from '../ConfirmModal';
import TopBarSearch from './TopBarSearch';
import { getRoleText, getInitials } from '../../services/userService';

// "2026-11-19T10:00:00Z" -> "19 Nov, 10:00"
function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TopBar() {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead, showToast } = useNotifications();
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const navigate = useNavigate();

  // Click on a notification: mark it as read, then open its page (if it has one).
  const handleNotificationClick = (n) => {
    if (!n.read) markAsRead(n.id);
    if (n.link) navigate(n.link);
  };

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
      {/* Phone: logo (d-md-none = hidden from 768px up) */}
      <Link to="/" className="topbar__brand d-md-none">
        <span className="app-logo">SMU</span>
        <span>
          Journey<span className="brand-plus">+</span>
        </span>
      </Link>

      {/* Desktop: search box */}
      <div className="d-none d-md-block flex-grow-1">
        <TopBarSearch />
      </div>

      <div className="topbar__right">
        {/* ---------- Notification bell ---------- */}
        <Dropdown align="end">
          <Dropdown.Toggle
            as="button"
            className="topbar__icon-btn no-caret"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="topbar__dot" />}
          </Dropdown.Toggle>

          <Dropdown.Menu className="notif-menu">
            <div className="notif-menu__header">
              <strong>Notifications {unreadCount > 0 && <span className="text-muted-custom">({unreadCount} new)</span>}</strong>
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
                onClick={() => handleNotificationClick(n)}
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
          <Dropdown.Toggle as="button" className="topbar__user no-caret" aria-label="Account menu">
            <span className="avatar">{getInitials(user)}</span>
            {/* name and role: hidden on phones to save space */}
            <span className="d-none d-md-block">
              <span className="topbar__user-name">
                {user.firstName} {user.lastName}
              </span>
              <span className="topbar__user-role">{getRoleText(user)}</span>
            </span>
          </Dropdown.Toggle>
          <Dropdown.Menu>
            <Dropdown.Header>
              <div className="fw-bold">
                {user.firstName} {user.lastName}
              </div>
              <div className="small text-muted-custom">{user.email}</div>
              <div className="small text-muted-custom">{getRoleText(user)}</div>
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
        message="This reloads the demo data of the modules not yet on the server (Requests, Absences, Progress, News). Accounts, Lost & Found and Bookings are in MongoDB and are not touched. You will be logged out."
        confirmText="Reset"
        variant="danger"
        onConfirm={handleReset}
        onClose={() => setShowResetConfirm(false)}
      />
    </header>
  );
}

export default TopBar;
