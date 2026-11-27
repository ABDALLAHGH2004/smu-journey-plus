// AbsencesPage.jsx  (Module 3 – Requests & Absences)
// Students follow their absences and justify them; admins review the justifications.
// The page only chooses which view to show from the role.

import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import StudentAbsences from '../components/absences/StudentAbsences';
import AdminJustifications from '../components/absences/AdminJustifications';
import '../requests.css';

function AbsencesPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';

  return (
    <>
      <PageHeader
        title="Absences"
        subtitle={
          isAdmin
            ? 'Review the absence justifications sent by students.'
            : 'Follow your absences and justify them with a proof.'
        }
      />
      {isAdmin ? <AdminJustifications /> : <StudentAbsences />}
    </>
  );
}

export default AbsencesPage;
