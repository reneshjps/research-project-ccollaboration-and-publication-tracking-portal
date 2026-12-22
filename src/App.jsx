import { Navigate, Route, Routes } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import { AccountStatusPage, AdminLoginPage, ForgotPasswordPage, LoginPage, PendingApprovalPage, RegisterPage, ResetPasswordPage, UnauthorizedPage } from './pages/AuthPages'
import DashboardHome, { PlaceholderPage, ProfilePage } from './pages/DashboardPagesV2'
import AdminDashboardLayout from './components/AdminDashboardLayout'
import { AdminDashboardPage, AdminDirectoryPage, ActivityLogsPage, DepartmentManagementPage, EmptyAdminModule } from './pages/AdminPages'
import DashboardLayout from './components/DashboardLayoutV2'
import ProtectedRoute from './components/ProtectedRoute'

function RoleWorkspace({ role }) {
  return <ProtectedRoute role={role}><DashboardLayout role={role} /></ProtectedRoute>
}

function AdminWorkspace() {
  return <ProtectedRoute role="admin"><AdminDashboardLayout /></ProtectedRoute>
}

export default function App() {
  return <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/admin-login" element={<AdminLoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/pending-approval" element={<PendingApprovalPage />} />
    <Route path="/account-status" element={<AccountStatusPage />} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />
    {['faculty', 'student'].map((role) => <Route key={role} path={`/${role}`} element={<RoleWorkspace role={role} />}><Route index element={<Navigate to="dashboard" replace />} /><Route path="dashboard" element={<DashboardHome role={role} />} /><Route path="projects" element={<PlaceholderPage title="Research projects" description="Discover, organize and manage research initiatives." />} /><Route path="researchers" element={<PlaceholderPage title="Researchers" description="Meet the people shaping your academic research community." />} /><Route path="settings" element={<ProfilePage />} /><Route path="settings/profile" element={<ProfilePage />} /></Route>)}
    <Route path="/admin" element={<AdminWorkspace />}><Route index element={<Navigate to="dashboard" replace />} /><Route path="dashboard" element={<AdminDashboardPage />} /><Route path="users" element={<AdminDirectoryPage />} /><Route path="students" element={<AdminDirectoryPage mode="student" />} /><Route path="faculty" element={<AdminDirectoryPage mode="faculty" />} /><Route path="faculty-approvals" element={<AdminDirectoryPage mode="approvals" />} /><Route path="departments" element={<DepartmentManagementPage />} /><Route path="projects" element={<EmptyAdminModule title="Research projects" description="Research project administration will appear here as the next database-backed module is added." />} /><Route path="publications" element={<EmptyAdminModule title="Publications" description="Publication administration is reserved for the publication workflow module." />} /><Route path="reports" element={<EmptyAdminModule title="Reports" description="Reports will appear here when reporting queries are introduced." />} /><Route path="activity-logs" element={<ActivityLogsPage />} /><Route path="settings" element={<ProfilePage />} /><Route path="settings/profile" element={<ProfilePage />} /></Route>
    <Route path="/dashboard" element={<Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
