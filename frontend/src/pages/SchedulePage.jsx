// SchedulePage.jsx
// Everything coming up for the logged-in user, grouped by day:
// exams, office-hour meetings and room reservations (agendaService).
// The admin sees every room reservation on campus.

import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLoad } from '../hooks/useLoad';
import { getAgenda } from '../services/agendaService';
import PageHeader from '../components/PageHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorState from '../components/ErrorState';
import AgendaList from '../components/AgendaList';

// '2026-11-30' -> 'Monday 30 November'
function dayTitle(dateString) {
  return new Date(`${dateString}T00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

function SchedulePage() {
  const { user } = useAuth();
  const load = useCallback(() => getAgenda(user), [user]);
  const { data: items, error, reload } = useLoad(load);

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

      {error && <ErrorState error={error} onRetry={reload} />}
      {!error && !items && <LoadingSpinner />}
      {!error && items && items.length === 0 && <AgendaList items={[]} />}
      {!error && days.map((day) => (
        <section key={day} className="card-surface mb-3">
          <h2 className="h6 fw-bold mb-1">{dayTitle(day)}</h2>
          <AgendaList items={items.filter((item) => item.date === day)} />
        </section>
      ))}
    </>
  );
}

export default SchedulePage;
