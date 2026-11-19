// Sidebar.jsx
// The menu on the left. Shows only the links the current user's role can open,
// grouped by module. Used twice by AppLayout: fixed on desktop, inside an Offcanvas on mobile.
// Props:
//   onNavigate - called after a link is clicked (used to close the mobile menu)

import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NAV_GROUPS } from '../../config/navigation';

function Sidebar({ onNavigate }) {
  const { hasRole } = useAuth();

  // For each group keep only the allowed links, then drop groups that end up empty.
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => hasRole(...link.roles)),
  })).filter((group) => group.links.length > 0);

  return (
    <nav className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo">SMU</span>
        <span>
          Journey<span className="text-accent">+</span>
        </span>
      </div>

      {visibleGroups.map((group) => (
        <div key={group.name} className="sidebar__group">
          <div className="sidebar__group-title">{group.name}</div>
          {group.links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'} // "/" should only be active on the dashboard itself
                className="sidebar__link" // NavLink adds the "active" class automatically
                onClick={onNavigate}
              >
                <Icon size={18} />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export default Sidebar;
