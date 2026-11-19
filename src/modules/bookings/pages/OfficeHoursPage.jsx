// OfficeHoursPage.jsx  (Module 2 – Bookings)
// Students book office hours; professors manage their hours and meetings.
// The page only chooses which view to show from the role.

import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import StudentOfficeHours from '../components/student/StudentOfficeHours';
import ProfessorOfficeHours from '../components/professor/ProfessorOfficeHours';
import '../bookings.css';

function OfficeHoursPage() {
  const { user } = useAuth();
  const isProfessor = user.role === 'professor';

  return (
    <>
      <PageHeader
        title="Office hours"
        subtitle={
          isProfessor
            ? 'Set your weekly hours and manage your meetings with students.'
            : 'Book a 15-minute meeting with a professor.'
        }
      />
      {isProfessor ? <ProfessorOfficeHours /> : <StudentOfficeHours />}
    </>
  );
}

export default OfficeHoursPage;
