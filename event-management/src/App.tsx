import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { OrganizerDashboard } from './pages/OrganizerDashboard';
import { VendorPhotographerDashboard } from './pages/VendorPhotographerDashboard';
import { StudentDashboard } from './pages/StudentDashboard';

function DashboardRedirect() {
  const { userData, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  if (!userData) {
    return <Navigate to="/login" />;
  }

  return <Navigate to={`/dashboard/${userData.role}`} />;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<DashboardRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            path="/dashboard/organizer"
            element={
              <ProtectedRoute allowedRoles={['organizer']}>
                <OrganizerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/vendor"
            element={
              <ProtectedRoute allowedRoles={['vendor']}>
                <VendorPhotographerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/photographer"
            element={
              <ProtectedRoute allowedRoles={['photographer']}>
                <VendorPhotographerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard/student"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <StudentDashboard />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
