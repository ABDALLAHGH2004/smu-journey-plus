// AbsencesPage.jsx  (Module 3 – Requests & Absences)
// PLACEHOLDER: replace the EmptyState with the real page.

import { CalendarX } from 'react-bootstrap-icons';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';

function AbsencesPage() {
  return (
    <>
      <PageHeader title="Absences" subtitle="Justify absences and follow your absence count." />
      <EmptyState icon={CalendarX} title="Coming soon" message="What this module will do:">
        <ul className="placeholder-list">
          <li>Absence count per course (from courseService)</li>
          <li>Upload a proof to justify an absence; admin approves or rejects</li>
          <li>Alerts: &quot;1 more absence and you're eliminated&quot;</li>
        </ul>
      </EmptyState>
    </>
  );
}

export default AbsencesPage;
