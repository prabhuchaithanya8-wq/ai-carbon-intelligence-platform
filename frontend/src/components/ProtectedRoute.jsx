import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { LoadingSpinner } from './Feedback.jsx'

export function ProtectedRoute() {
  const { isAuth, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>
  if (!isAuth) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

export function RoleProtectedRoute({ allow = [] }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>
  if (!user) return <Navigate to="/login" replace />
  if (allow.length && !allow.includes(user.role)) {
    return <Navigate to={user.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal'} replace />
  }
  return <Outlet />
}

export function PublicOnlyRoute({ children }) {
  const { isAuth, loading, user } = useAuth()
  if (loading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>
  if (isAuth && user) {
    return <Navigate to={user.role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal'} replace />
  }
  return children
}
