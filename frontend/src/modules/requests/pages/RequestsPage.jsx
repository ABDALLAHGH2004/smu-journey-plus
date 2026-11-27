// RequestsPage.jsx  (Module 3 – Requests & Absences)
// Students request official documents; admins process them.
// The page only chooses which view to show from the role.

import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import StudentRequests from '../components/requests/StudentRequests';
import AdminRequestQueue from '../components/requests/AdminRequestQueue';
import '../requests.css';

function RequestsPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  return (
    <>
      <PageHeader
        title="Administrative requests"
        subtitle={
          isAdmin
            ? 'Process the document requests of the students.'
            : 'Request official documents and follow their status.'
        }
      />
      {isAdmin ? <AdminRequestQueue /> : <StudentRequests />}
    </>
  );
}

export default RequestsPage;
