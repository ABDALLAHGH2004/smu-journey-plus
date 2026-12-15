// App.jsx
// Routes only. Which roles can open each page comes from config/navigation.js (rolesFor).

import { Routes, Route } from 'react-router-dom';
import { rolesFor } from './config/navigation';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import NotFoundPage from './pages/NotFoundPage';
import SchedulePage from './pages/SchedulePage';

import LostFoundPage from './modules/lostfound/pages/LostFoundPage';
import ItemPage from './modules/lostfound/pages/ItemPage';
import AdminDashboardPage from './modules/lostfound/pages/AdminDashboardPage';
import OfficeHoursPage from './modules/bookings/pages/OfficeHoursPage';
import ProfessorPage from './modules/bookings/pages/ProfessorPage';
import RoomBookingPage from './modules/bookings/pages/RoomBookingPage';
import RequestsPage from './modules/requests/pages/RequestsPage';
import RequestPage from './modules/requests/pages/RequestPage';
import AbsencesPage from './modules/requests/pages/AbsencesPage';
import FinalCalculatorPage from './modules/progress/pages/FinalCalculatorPage';
import DegreeProgressPage from './modules/progress/pages/DegreeProgressPage';
import ExamsPage from './modules/progress/pages/ExamsPage';
import ExamPage from './modules/progress/pages/ExamPage';
import MyCoursesPage from './modules/progress/pages/MyCoursesPage';
import NewsPage from './modules/news/pages/NewsPage';
import NewsItemPage from './modules/news/pages/NewsItemPage';

// path -> page component. The roles for each path are in navigation.js.
// ':id' = a dynamic route: /requests/65f0... opens RequestPage, which reads the id with useParams().
const PROTECTED_PAGES = [
  { path: '/', element: <DashboardPage /> },
  { path: '/schedule', element: <SchedulePage /> },
  { path: '/news', element: <NewsPage /> },
  { path: '/news/:id', element: <NewsItemPage /> },
  { path: '/lost-found', element: <LostFoundPage /> },
  { path: '/lost-found/:id', element: <ItemPage /> },
  { path: '/admin', element: <AdminDashboardPage /> },
  { path: '/office-hours', element: <OfficeHoursPage /> },
  { path: '/professors/:id', element: <ProfessorPage /> },
  { path: '/rooms', element: <RoomBookingPage /> },
  { path: '/requests', element: <RequestsPage /> },
  { path: '/requests/:id', element: <RequestPage /> },
  { path: '/absences', element: <AbsencesPage /> },
  { path: '/calculator', element: <FinalCalculatorPage /> },
  { path: '/progress', element: <DegreeProgressPage /> },
  { path: '/exams', element: <ExamsPage /> },
  { path: '/exams/:id', element: <ExamPage /> },
  { path: '/my-courses', element: <MyCoursesPage /> },
];

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Everything inside needs a logged-in user and is shown inside the layout (sidebar + top bar) */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        {PROTECTED_PAGES.map((page) => (
          <Route
            key={page.path}
            path={page.path}
            element={<ProtectedRoute allowedRoles={rolesFor(page.path)}>{page.element}</ProtectedRoute>}
          />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
