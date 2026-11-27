// AppLayout.jsx
// The frame around every logged-in page: sidebar + top bar + the current page.
// <Outlet /> is where React Router puts the page that matches the URL.
//
// Desktop (>= 768px): the dark sidebar is always visible on the left.
// Phone   (<  768px): no sidebar; a tab bar at the bottom (BottomNav). Its "More" button
//                     opens the same sidebar in an Offcanvas (slide-in panel).
//
// The sidebar badges (pending requests, absence alert) are computed here once
// and given to both sidebars.

import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import { useAuth } from '../../context/AuthContext';
import { getCoursesByStudent, needsAbsenceAlert } from '../../services/courseService';
import { getMyRequests, getAllRequests } from '../../modules/requests/services/requestService';
import { getAllJustifications } from '../../modules/requests/services/absenceService';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import BottomNav from './BottomNav';

// { requests, absences } for the sidebar badges.
//   student: requests still waiting (pending / in progress), "!" if a course has an absence alert
//   admin:   new requests to process, absence proofs to review
async function loadBadges(user) {
  if (user.role === 'student') {
    const [requests, courses] = await Promise.all([getMyRequests(user.id), getCoursesByStudent(user.id)]);
    return {
      requests: requests.filter((r) => r.status === 'pending' || r.status === 'in_progress').length,
      absences: courses.some(needsAbsenceAlert) ? '!' : '',
    };
  }
  if (user.role === 'admin') {
    const [requests, proofs] = await Promise.all([getAllRequests(), getAllJustifications()]);
    return {
      requests: requests.filter((r) => r.status === 'pending').length,
      absences: proofs.filter((j) => j.status === 'pending').length,
    };
  }
  return {}; // professors have no badges
}

function AppLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [badges, setBadges] = useState({});

  // Reload the badges when the page changes (e.g. after sending a request).
  useEffect(() => {
    loadBadges(user).then(setBadges);
  }, [user, pathname]);

  return (
    <div className="app-layout">
      {/* Desktop sidebar: hidden on phones with d-none, shown from md up with d-md-block */}
      <aside className="app-layout__sidebar d-none d-md-block">
        <Sidebar badges={badges} />
      </aside>

      {/* Phone menu ("More" in the bottom bar) */}
      <Offcanvas show={showMobileMenu} onHide={() => setShowMobileMenu(false)} className="mobile-menu">
        <Offcanvas.Header closeButton closeVariant="white" />
        <Offcanvas.Body className="p-0">
          <Sidebar badges={badges} onNavigate={() => setShowMobileMenu(false)} />
        </Offcanvas.Body>
      </Offcanvas>

      <div className="app-layout__main">
        <TopBar />
        <main className="app-layout__content">
          <Outlet />
        </main>
      </div>

      <BottomNav onMoreClick={() => setShowMobileMenu(true)} />
    </div>
  );
}

export default AppLayout;
