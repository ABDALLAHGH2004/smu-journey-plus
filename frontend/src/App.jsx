// App.jsx
// Routes only. Which roles can open each page comes from config/navigation.js (rolesFor).
//
// lazy(): the code of a page is downloaded the first time it is opened, not when the app starts.
// So the login page doesn't wait for the code of the calculator. While it downloads, <Suspense>
// shows the spinner (here for the public pages, in AppLayout for the others).

import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { rolesFor } from './config/navigation';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

const LoginPage = lazy(() => import('./pages/LoginPage'));
const SignupPage = lazy(() => import('./pages/SignupPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const SchedulePage = lazy(() => import('./pages/SchedulePage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

const LostFoundPage = lazy(() => import('./modules/lostfound/pages/LostFoundPage'));
const ItemPage = lazy(() => import('./modules/lostfound/pages/ItemPage'));
const AdminDashboardPage = lazy(() => import('./modules/lostfound/pages/AdminDashboardPage'));
const OfficeHoursPage = lazy(() => import('./modules/bookings/pages/OfficeHoursPage'));
const ProfessorPage = lazy(() => import('./modules/bookings/pages/ProfessorPage'));
const RoomBookingPage = lazy(() => import('./modules/bookings/pages/RoomBookingPage'));
const RequestsPage = lazy(() => import('./modules/requests/pages/RequestsPage'));
const RequestPage = lazy(() => import('./modules/requests/pages/RequestPage'));
const AbsencesPage = lazy(() => import('./modules/requests/pages/AbsencesPage'));
const FinalCalculatorPage = lazy(() => import('./modules/progress/pages/FinalCalculatorPage'));
const DegreeProgressPage = lazy(() => import('./modules/progress/pages/DegreeProgressPage'));
const ExamsPage = lazy(() => import('./modules/progress/pages/ExamsPage'));
const ExamPage = lazy(() => import('./modules/progress/pages/ExamPage'));
const MyCoursesPage = lazy(() => import('./modules/progress/pages/MyCoursesPage'));
const NewsPage = lazy(() => import('./modules/news/pages/NewsPage'));
const NewsItemPage = lazy(() => import('./modules/news/pages/NewsItemPage'));

// path -> page component. The roles for each path are in navigation.js.
// ':id' = a dynamic route: /requests/65f0... opens RequestPage, which reads the id with useParams().
const PROTECTED_PAGES = [
  { path: '/', element: <DashboardPage /> },
  { path: '/profile', element: <ProfilePage /> },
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
    <Suspense fallback={<LoadingSpinner fullPage />}>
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
    </Suspense>
  );
}

export default App;
