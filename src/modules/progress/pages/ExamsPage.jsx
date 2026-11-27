// ExamsPage.jsx  (Module 4 – Academic Progress)
// Students see their exams (countdown, calendar, seat); professors see the exams of the
// courses they teach. The page only chooses which view to show from the role.

import { useAuth } from '../../../context/AuthContext';
import PageHeader from '../../../components/PageHeader';
import StudentExams from '../components/exams/StudentExams';
import ProfessorExams from '../components/exams/ProfessorExams';
import '../progress.css';

function ExamsPage() {
  const { user } = useAuth();
  const isProfessor = user.role === 'professor';

  return (
    <>
      <PageHeader
        title="Exams"
        subtitle={
          isProfessor
            ? 'Exams of the courses you teach, with room and number of students.'
            : 'Your exams with date, room, seat and a countdown.'
        }
      />
      {isProfessor ? <ProfessorExams /> : <StudentExams />}
    </>
  );
}

export default ExamsPage;
