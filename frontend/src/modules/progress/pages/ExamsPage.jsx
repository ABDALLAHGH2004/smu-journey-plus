// ExamsPage.jsx  (Module 4 – Academic Progress)
// Students see their exams (countdown, calendar, seat); professors see the exams of the
// courses they teach; the admin plans the exams and the seats.
// The page only chooses which view to show from the role.

import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import StudentExams from '../components/exams/StudentExams';
import ProfessorExams from '../components/exams/ProfessorExams';
import AdminExams from '../components/exams/AdminExams';
import '../progress.css';

function ExamsPage() {
  const { user } = useAuth();
  // One subtitle and one view per role.
  const VIEWS = {
    student: { subtitle: 'Your exams with date, room, seat and a countdown.', view: <StudentExams /> },
    professor: { subtitle: 'Exams of the courses you teach, with room and number of students.', view: <ProfessorExams /> },
    admin: { subtitle: 'Plan the exams and give every enrolled student a seat.', view: <AdminExams /> },
  };
  const { subtitle, view } = VIEWS[user.role];

  return (
    <>
      <PageHeader title="Exams" subtitle={subtitle} />
      {view}
    </>
  );
}

export default ExamsPage;
