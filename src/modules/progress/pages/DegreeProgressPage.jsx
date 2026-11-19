// DegreeProgressPage.jsx  (Module 4 – Academic Progress)
// PLACEHOLDER: replace the EmptyState with the real page.

import { Mortarboard } from 'react-bootstrap-icons';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';

function DegreeProgressPage() {
  return (
    <>
      <PageHeader title="Degree progress" subtitle="Follow the credits you completed and what's left." />
      <EmptyState icon={Mortarboard} title="Coming soon" message="What this module will do:">
        <ul className="placeholder-list">
          <li>Credits completed and remaining, with a progress bar</li>
          <li>Courses of the current semester and their credits</li>
          <li>List of completed and remaining courses</li>
        </ul>
      </EmptyState>
    </>
  );
}

export default DegreeProgressPage;
