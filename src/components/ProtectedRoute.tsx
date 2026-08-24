import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: string[]
  centralAdminOnly?: boolean
  branchAdminOnly?: boolean
}

export function ProtectedRoute({ 
  children, 
  requiredRole,
  centralAdminOnly = false,
  branchAdminOnly = false
}: ProtectedRouteProps) {
  const { isAuthenticated, user, isCentralAdmin, isBranchAdmin } = useAuthStore()

  // Also check localStorage directly as fallback during hydration
  const hasToken = isAuthenticated || !!localStorage.getItem('authToken')

  if (!hasToken) {
    const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
    window.location.href = `${loginUrl}?tab=client`
    return null
  }

  // Check role-based access
  if (requiredRole && user && !requiredRole.includes(user.role)) {
    return <Navigate to="/home" replace />
  }

  // Check Central Admin only access
  if (centralAdminOnly && !isCentralAdmin()) {
    return <Navigate to="/home" replace />
  }

  // Check Branch Admin only access
  if (branchAdminOnly && !isBranchAdmin()) {
    return <Navigate to="/home" replace />
  }

  return <>{children}</>
}