// ExamsPage.jsx  (Module 4 – Academic Progress)
// PLACEHOLDER: replace the EmptyState with the real page.

import { CalendarEvent } from 'react-bootstrap-icons';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';

function ExamsPage() {
  return (
    <>
      <PageHeader title="Exams" subtitle="Your exams with date, room, seat and a countdown." />
      <EmptyState icon={CalendarEvent} title="Coming soon" message="What this module will do:">
        <ul className="placeholder-list">
          <li>List of exams with date, room and seat</li>
          <li>Countdown to the next exam</li>
          <li>Calendar view of the exam period</li>
        </ul>
      </EmptyState>
    </>
  );
}

export default ExamsPage;
