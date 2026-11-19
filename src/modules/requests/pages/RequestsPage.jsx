// RequestsPage.jsx  (Module 3 – Requests & Absences)
// PLACEHOLDER: replace the EmptyState with the real page.

import { FileEarmarkText } from 'react-bootstrap-icons';
import PageHeader from '../../../components/PageHeader';
import EmptyState from '../../../components/EmptyState';

function RequestsPage() {
  return (
    <>
      <PageHeader title="Administrative requests" subtitle="Request official documents and follow their status." />
      <EmptyState icon={FileEarmarkText} title="Coming soon" message="What this module will do:">
        <ul className="placeholder-list">
          <li>Students request documents (enrollment certificate, transcript…)</li>
          <li>Track the status: pending → in progress → ready</li>
          <li>Admins process the requests</li>
        </ul>
      </EmptyState>
    </>
  );
}

export default RequestsPage;
