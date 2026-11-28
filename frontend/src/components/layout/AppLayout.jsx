// AppLayout.jsx
// The frame around every logged-in page: sidebar + top bar + the current page.
// <Outlet /> is where React Router puts the page that matches the URL.
//
// Desktop (>= 768px): the sidebar is always visible on the left.
// Phone   (<  768px): no sidebar; a tab bar at the bottom (BottomNav). Its "More" button
//                     opens the same sidebar full screen in an Offcanvas.
//
// The sidebar badges (pending requests, absence alert) are computed here once
// and given to both sidebars.

import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { needsAbsenceAlert } from '../../services/courseService';
import { getDashboard } from '../../services/dashboardService';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import BottomNav from './BottomNav';

// { requests, absences } for the sidebar badges.
//   student: requests still waiting (pending / in progress), "!" if a course has an absence alert
//   admin:   new requests to process, absence proofs to review
// One call to GET /api/dashboard gives everything the badges need.
async function loadBadges(user) {
  if (user.role === 'professor') return {}; // professors have no badges
  const data = await getDashboard();
  if (user.role === 'student') {
    return {
      requests: data.requests.filter((r) => r.status === 'pending' || r.status === 'in_progress').length,
      absences: data.courses.some(needsAbsenceAlert) ? '!' : '',
    };
  }
  return { requests: data.requestsByStatus.pending, absences: data.proofsToReview };
}

function AppLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [badges, setBadges] = useState({});

  // Reload the badges when the page changes (e.g. after sending a request).
  useEffect(() => {
    loadBadges(user)
      .then(setBadges)
      .catch(() => setBadges({})); // no badges rather than a crash if the server is busy
  }, [user, pathname]);

  return (
    <div className="app-layout">
      {/* Keyboard users jump over the menu straight to the page (see .skip-link in global.css) */}
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      {/* Desktop sidebar: hidden on phones with d-none, shown from md up with d-md-block */}
      <aside className="app-layout__sidebar d-none d-md-block">
        <Sidebar badges={badges} />
      </aside>

      {/* Phone menu ("More" in the bottom bar) */}
      <Offcanvas show={showMobileMenu} onHide={() => setShowMobileMenu(false)} className="mobile-menu">
        {/* full-screen menu on phones (see .mobile-menu in global.css) */}
        <Offcanvas.Header closeButton closeLabel="Close the menu" />
        <Offcanvas.Body className="p-0">
          <Sidebar badges={badges} onNavigate={() => setShowMobileMenu(false)} />
        </Offcanvas.Body>
      </Offcanvas>

      <div className="app-layout__main">
        <TopBar />
        <main className="app-layout__content" id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <BottomNav onMoreClick={() => setShowMobileMenu(true)} />
    </div>
  );
}

export default AppLayout;
