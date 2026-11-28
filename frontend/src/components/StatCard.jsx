// StatCard.jsx
// One figure of a dashboard: a rule on top, a title, a big serif number and a one-line caption, e.g.
//   ───────────────────
//   Pending requests
//   2
//   Transcript in progress
// Side by side, the figures read like the totals row of a printed report (see .stat-card in global.css).
// Props:
//   label    - the title at the top
//   shortLabel - (optional) shorter title used on phones, e.g. "Absences"
//   value    - the big number (or short text)
//   icon, variant - still accepted so the dashboards don't change, but not shown any more
//                   (icons in colored squares made every card look the same)
//   caption  - small line under the number (optional)
//   captionDanger - true: the caption is red (e.g. "2 courses at risk")
//   to       - a path: the whole card becomes a link (optional)
//   children - anything extra under the number (optional), e.g. a progress bar

import { Link } from 'react-router-dom';

function StatCard({ label, shortLabel, value, caption, captionDanger = false, to, children }) {
  const content = (
    <>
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
      <Link to={to} className="stat-card">
        {content}
      </Link>
    );
  }
  return <div className="stat-card">{content}</div>;
}

export default StatCard;
