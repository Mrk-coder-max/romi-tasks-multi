import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import ChildHome from './pages/child/ChildHome';
import ChildTasks from './pages/child/ChildTasks';
import ChildHistory from './pages/child/ChildHistory';
import ChildAchievements from './pages/child/ChildAchievements';
import ChildWithdraw from './pages/child/ChildWithdraw';
import ParentHome from './pages/parent/ParentHome';
import ParentApprove from './pages/parent/ParentApprove';
import ParentWithdrawals from './pages/parent/ParentWithdrawals';
import ParentReports from './pages/parent/ParentReports';
import ParentSettings from './pages/parent/ParentSettings';
import Layout from './components/Layout';
import LoadingScreen from './components/LoadingScreen';

function ProtectedRoute({ children, requireParent = false }) {
  const { user, family, loading, isLoggedIn } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  if (requireParent && user.role !== 'parent') return <Navigate to="/" replace />;

  return children;
}

export default function App() {
  const { user, loading, isLoggedIn } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/login" element={isLoggedIn ? <Navigate to="/" replace /> : <LoginPage />} />

      {/* Family URL - direct link with family code */}
      <Route path="/f/:familyCode" element={isLoggedIn ? <Navigate to="/" replace /> : <LoginPage />} />

      {/* Admin Routes */}
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />

      {/* Child Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          <Layout>
            {user?.role === 'child' ? <ChildHome /> : <ParentHome />}
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/tasks" element={
        <ProtectedRoute>
          <Layout>
            <ChildTasks />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/history" element={
        <ProtectedRoute>
          <Layout>
            <ChildHistory />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/achievements" element={
        <ProtectedRoute>
          <Layout>
            <ChildAchievements />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/withdraw" element={
        <ProtectedRoute>
          <Layout>
            <ChildWithdraw />
          </Layout>
        </ProtectedRoute>
      } />
      
      {/* Parent Routes */}
      <Route path="/approve" element={
        <ProtectedRoute requireParent>
          <Layout>
            <ParentApprove />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/withdrawals" element={
        <ProtectedRoute requireParent>
          <Layout>
            <ParentWithdrawals />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/reports" element={
        <ProtectedRoute requireParent>
          <Layout>
            <ParentReports />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="/settings" element={
        <ProtectedRoute requireParent>
          <Layout>
            <ParentSettings />
          </Layout>
        </ProtectedRoute>
      } />
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
