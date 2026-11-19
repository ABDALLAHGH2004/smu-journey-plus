// AppLayout.jsx
// The frame around every logged-in page: sidebar + top bar + the current page.
// <Outlet /> is where React Router puts the page that matches the URL.
//
// Desktop (>= 768px): the sidebar is always visible on the left.
// Mobile  (<  768px): the sidebar is hidden and opens in an Offcanvas (slide-in panel)
//                     when the user taps the menu button in the TopBar.

import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Offcanvas } from 'react-bootstrap';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

function AppLayout() {
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  return (
    <div className="app-layout">
      {/* Desktop sidebar: hidden on mobile with d-none, shown from md up with d-md-block */}
      <aside className="app-layout__sidebar d-none d-md-block">
        <Sidebar />
      </aside>

      {/* Mobile sidebar */}
      <Offcanvas
        show={showMobileMenu}
        onHide={() => setShowMobileMenu(false)}
        className="mobile-menu"
      >
        <Offcanvas.Header closeButton closeVariant="white" />
        <Offcanvas.Body className="p-0">
          <Sidebar onNavigate={() => setShowMobileMenu(false)} />
        </Offcanvas.Body>
      </Offcanvas>

      <div className="app-layout__main">
        <TopBar onMenuClick={() => setShowMobileMenu(true)} />
        <main className="app-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
