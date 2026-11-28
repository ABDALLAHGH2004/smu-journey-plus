// DashboardIntro.jsx
// The top of every dashboard, set straight on the page (no card): date, a big serif greeting,
// a one-line summary, an optional alert (children) and the quick-action buttons.
// Props:
//   user     - the logged-in user
//   summary  - one sentence under the greeting
//   actions  - [{ label, to }] quick-action buttons
//   children - optional alert shown between the summary and the buttons

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import { greeting, todayLine } from './dashboardHelpers';

function DashboardIntro({ user, summary, actions, children }) {
  return (
    <section className="dash-intro">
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
          <Button key={action.to + action.label} as={Link} to={action.to} variant="outline-secondary">
            {action.label}
          </Button>
        ))}
      </div>
    </section>
  );
}

export default DashboardIntro;
