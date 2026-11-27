// DashboardIntro.jsx
// The big white card at the top of every dashboard: date, greeting, one-line summary,
// an optional alert (children) and the quick-action buttons.
// On phones the card "opens up" (see dashboard.css): the greeting goes on the dark header
// and the dark card (next exam...) slides between the greeting and the alert.
// Props:
//   user     - the logged-in user
//   summary  - one sentence under the greeting
//   actions  - [{ label, to }] quick-action buttons
//   children - optional alert shown between the summary and the buttons

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { Plus } from 'react-bootstrap-icons';
import { greeting, todayLine } from './dashboardHelpers';

function DashboardIntro({ user, summary, actions, children }) {
  return (
    <section className="dash-intro card-surface card-surface--lg">
      <div className="dash-greeting">
        <div className="dash-greeting__date">{todayLine()}</div>
        <h1 className="dash-greeting__title">
          {greeting()}, {user.firstName}
        </h1>
        <p className="dash-greeting__summary">{summary}</p>
      </div>

      {children}

      <div className="dash-actions">
        {actions.map((action) => (
          <Button key={action.to + action.label} as={Link} to={action.to} variant="soft" size="sm">
            <Plus size={18} aria-hidden="true" /> {action.label}
          </Button>
        ))}
      </div>
    </section>
  );
}

export default DashboardIntro;
