// AgendaList.jsx
// The "Coming up" list: a date tile, a title, a details line and a tag (Exam / Meeting / Room).
// The items come from agendaService.getAgenda().
// Props:
//   items - agenda items
//   limit - show only the first "limit" items (optional)

import { Link } from 'react-router-dom';
import EmptyState from './EmptyState';
import { CalendarCheck } from 'react-bootstrap-icons';

// kind -> text and color of the tag
const KINDS = {
  exam: { label: 'Exam', color: 'danger' },
  meeting: { label: 'Meeting', color: 'info' },
  room: { label: 'Room', color: 'success' },
};

function AgendaList({ items, limit }) {
  if (items.length === 0) {
    return <EmptyState icon={CalendarCheck} title="Nothing coming up" message="Your exams, meetings and room bookings will show here." />;
  }

  const shown = limit ? items.slice(0, limit) : items;

  return (
    <ul className="agenda">
      {shown.map((item) => {
        const date = new Date(`${item.date}T00:00`);
        return (
          <li key={`${item.kind}-${item.id}`} className="agenda__item">
            {/* Date tile: exams are dark, the rest light blue */}
            <div className={`agenda__date ${item.kind === 'exam' ? 'agenda__date--dark' : ''}`}>
              <span className="agenda__day">{date.getDate()}</span>
              <span className="agenda__month">{date.toLocaleDateString('en-GB', { month: 'short' })}</span>
            </div>
            <div className="agenda__text">
              <div className="agenda__title">
                {/* An exam has its own page */}
                {item.kind === 'exam' ? <Link to={`/exams/${item.id}`}>{item.title}</Link> : item.title}
              </div>
              <div className="agenda__details">{item.details}</div>
            </div>
            <span className={`status-pill status-pill--${KINDS[item.kind].color}`}>{KINDS[item.kind].label}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default AgendaList;
