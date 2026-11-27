// ComingUpCard.jsx
// "Coming up" card of the dashboards: exams, office hours and room bookings, soonest first.
// Props:
//   items - agenda items (agendaService.getAgenda)
//   limit - how many to show (default 4)

import { Link } from 'react-router-dom';
import AgendaList from '../../components/AgendaList';

function ComingUpCard({ items, limit = 4 }) {
  return (
    <section className="card-surface card-surface--lg h-100">
      <div className="card-title-row">
        <h3>Coming up</h3>
        <Link to="/schedule" className="card-link">
          Open schedule →
        </Link>
      </div>
      <AgendaList items={items} limit={limit} />
    </section>
  );
}

export default ComingUpCard;
