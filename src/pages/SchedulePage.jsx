// SchedulePage.jsx
// Everything coming up for the logged-in user, grouped by day:
// exams, office-hour meetings and room reservations (agendaService).
// The admin sees every room reservation on campus.

import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getAgenda } from '../services/agendaService';
import PageHeader from '../components/PageHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import AgendaList from '../components/AgendaList';

// '2026-11-30' -> 'Monday 30 November'
function dayTitle(dateString) {
  return new Date(`${dateString}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function SchedulePage() {
  const { user } = useAuth();
  const [items, setItems] = useState(null); // null = still loading

  useEffect(() => {
    getAgenda(user).then(setItems);
  }, [user]);

  // The different days, in order (the items are already sorted). A Set removes duplicates.
  const days = items ? [...new Set(items.map((item) => item.date))] : [];

  return (
    <>
      <PageHeader
        title="Schedule"
        subtitle={
          user.role === 'admin'
            ? 'Every upcoming room reservation on campus.'
            : 'Your exams, office-hour meetings and room reservations.'
        }
      />

      {items === null && <LoadingSpinner />}
      {items && items.length === 0 && <AgendaList items={[]} />}
      {days.map((day) => (
        <section key={day} className="card-surface mb-3">
          <h2 className="h6 fw-bold mb-1">{dayTitle(day)}</h2>
          <AgendaList items={items.filter((item) => item.date === day)} />
        </section>
      ))}
    </>
  );
}

export default SchedulePage;
