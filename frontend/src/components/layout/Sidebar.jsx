// Sidebar.jsx
// The dark menu on the left. Shows only the links the current user's role can open,
// grouped by section (Campus / Administration / Academics), with small badges.
// Used twice by AppLayout: fixed on desktop, inside an Offcanvas on phones.
// Props:
//   badges     - { requests: 2, absences: '!' } (computed in AppLayout; 0 or '' = no badge)
//   onNavigate - called after a link is clicked (used to close the mobile menu)

import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NAV_GROUPS } from '../../config/navigation';

function Sidebar({ badges = {}, onNavigate }) {
  const { hasRole } = useAuth();

  // For each group keep only the allowed links, then drop groups that end up empty.
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter((link) => hasRole(...link.roles)),
  })).filter((group) => group.links.length > 0);

  return (
    <nav className="sidebar" aria-label="Main menu">
      <Link to="/" className="sidebar__brand" onClick={onNavigate}>
        <span className="app-logo">SMU</span>
        <span>
          <span className="sidebar__brand-name d-block">
            Journey<span className="brand-plus">+</span>
          </span>
          <span className="sidebar__brand-sub">MedTech campus services</span>
        </span>
      </Link>

      {visibleGroups.map((group) => (
        <div key={group.name || 'main'} className="sidebar__group">
          {group.name && <div className="sidebar__group-title">{group.name}</div>}
          {group.links.map((link) => {
            const Icon = link.icon;
            const badge = link.badge ? badges[link.badge] : null;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'} // "/" should only be active on the dashboard itself
                className="sidebar__link" // NavLink adds the "active" class automatically
                onClick={onNavigate}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="sidebar__link-label">{link.label}</span>
                {/* "!" = absence alert (red), a number = things waiting (orange) */}
                {badge ? (
                  <span
                    className={`sidebar__badge ${badge === '!' ? 'sidebar__badge--danger' : ''}`}
                    aria-label={badge === '!' ? 'alert' : `${badge} waiting`}
                  >
                    {badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </div>
      ))}

      <div className="sidebar__help">
        <strong>Need help?</strong>
        Questions about a document or an absence? Send a request to the administration.
        {hasRole('student') && (
          <div className="mt-2">
            <Link to="/requests" onClick={onNavigate}>
              Open my requests →
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Sidebar;
