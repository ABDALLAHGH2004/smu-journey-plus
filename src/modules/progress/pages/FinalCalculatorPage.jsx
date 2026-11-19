// FinalCalculatorPage.jsx  (Module 4 – Academic Progress)
// PLACEHOLDER: replace the EmptyState with the real page.

import { Calculator } from 'react-bootstrap-icons';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';

function FinalCalculatorPage() {
  return (
    <>
      <PageHeader title="Final exam calculator" subtitle="Find the score you need on the final exam." />
      <EmptyState icon={Calculator} title="Coming soon" message="What this module will do:">
        <ul className="placeholder-list">
          <li>Pick a course and see your current scores (from courseService)</li>
          <li>&quot;You need at least X/100 on the final to pass&quot;</li>
          <li>Option to aim for a higher letter grade (B+, A…)</li>
        </ul>
      </EmptyState>
    </>
  );
}

export default FinalCalculatorPage;
