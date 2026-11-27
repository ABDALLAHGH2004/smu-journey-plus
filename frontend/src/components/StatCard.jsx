// StatCard.jsx
// A card with a title, a big number and a one-line caption, e.g.
//   Pending requests          [icon]
//   2
//   Transcript in progress
// Props:
//   label    - the title at the top
//   shortLabel - (optional) shorter title used on phones, e.g. "Absences"
//   value    - the big number (or short text)
//   icon     - icon component from react-bootstrap-icons (optional)
//   variant  - 'accent' | 'success' | 'warning' | 'danger' (color of the icon square)
//   caption  - small line under the number (optional)
//   captionDanger - true: the caption is red (e.g. "2 courses at risk")
//   to       - a path: the whole card becomes a link (optional)
//   children - anything extra under the number (optional), e.g. a progress bar

import { Link } from 'react-router-dom';

function StatCard({ label, shortLabel, value, icon: Icon, variant = 'accent', caption, captionDanger = false, to, children }) {
  const content = (
    <>
      <div className="stat-card__top">
        <span className="stat-card__label">
          {shortLabel ? (
            <>
              {/* phones show the short title, bigger screens the full one */}
              <span className="d-sm-none">{shortLabel}</span>
              <span className="d-none d-sm-inline">{label}</span>
            </>
          ) : (
            label
          )}
        </span>
        {Icon && (
          <span className={`stat-card__icon stat-card__icon--${variant}`} aria-hidden="true">
            <Icon size={16} />
          </span>
        )}
      </div>
      <div className="stat-card__value">{value}</div>
      {children}
      {caption && (
        <div className={`stat-card__caption ${captionDanger ? 'stat-card__caption--danger' : ''}`}>{caption}</div>
      )}
    </>
  );

  // With "to", the card is a link (Link from React Router, so no page reload).
  if (to) {
    return (
      <Link to={to} className="stat-card card-surface">
        {content}
      </Link>
    );
  }
  return <div className="stat-card card-surface">{content}</div>;
}

export default StatCard;
