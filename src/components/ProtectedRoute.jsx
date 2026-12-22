import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from './LoadingSpinner'

export default function ProtectedRoute({ children, role }) {
  const { session, profile, loading, isConfigured } = useAuth()
  const location = useLocation()

  if (loading) return <LoadingSpinner fullScreen label="Loading workspace" />
  if (!isConfigured) return <Navigate to="/login" replace state={{ from: location.pathname, configurationError: true }} />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!profile) return <LoadingSpinner fullScreen label="Loading your profile" />
  if (profile.account_status === 'suspended') return <Navigate to="/account-status" replace state={{ status: 'suspended' }} />
  if (profile.account_status === 'rejected' || profile.approval_status === 'rejected') return <Navigate to="/account-status" replace state={{ status: 'rejected' }} />
  if (profile.account_status !== 'active') return <Navigate to="/account-status" replace state={{ status: profile.account_status }} />
  if (role === 'admin' && (profile.role !== 'admin' || profile.approval_status !== 'approved')) return <Navigate to="/unauthorized" replace />
  if (profile.role === 'faculty' && profile.approval_status !== 'approved') return <Navigate to="/pending-approval" replace />
  if (role && profile.role !== role) return <Navigate to="/unauthorized" replace />
  return children
}
