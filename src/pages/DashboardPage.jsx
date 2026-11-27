// DashboardPage.jsx
// Home page: one dashboard per role (conditional rendering).
// Each dashboard is in src/pages/dashboard/ and loads its own data from the services.

import { useAuth } from '../context/AuthContext';
import StudentDashboard from './dashboard/StudentDashboard';
import ProfessorDashboard from './dashboard/ProfessorDashboard';
import AdminDashboard from './dashboard/AdminDashboard';
import './dashboard/dashboard.css';

function DashboardPage() {
  const { user } = useAuth();

  return (
    <>
      {user.role === 'student' && <StudentDashboard user={user} />}
      {user.role === 'professor' && <ProfessorDashboard user={user} />}
      {user.role === 'admin' && <AdminDashboard user={user} />}
    </>
  );
}

export default DashboardPage;
