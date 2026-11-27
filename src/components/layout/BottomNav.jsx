// BottomNav.jsx
// Phone only: tab bar at the bottom of the screen (4 tabs + "More").
// "More" opens the full menu (the Offcanvas in AppLayout).
// Props:
//   onMoreClick - opens the full menu

import { NavLink } from 'react-router-dom';
import { List } from 'react-bootstrap-icons';
import { useAuth } from '../../context/AuthContext';
import { BOTTOM_TABS } from '../../config/navigation';

function BottomNav({ onMoreClick }) {
  const { user } = useAuth();

  return (
    // d-md-none: hidden from 768px up (the sidebar is visible there)
    <nav className="bottom-nav d-md-none" aria-label="Quick menu">
      {BOTTOM_TABS[user.role].map((tab) => {
        const Icon = tab.icon;
        return (
          <NavLink key={tab.path} to={tab.path} end={tab.path === '/'} className="bottom-nav__item">
            <Icon size={20} aria-hidden="true" />
            {tab.label}
          </NavLink>
        );
      })}
      <button type="button" className="bottom-nav__item" onClick={onMoreClick}>
        <List size={20} aria-hidden="true" />
        More
      </button>
    </nav>
  );
}

export default BottomNav;
