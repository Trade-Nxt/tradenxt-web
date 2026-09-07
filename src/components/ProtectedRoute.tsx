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
  const { isAuthenticated, isInitialized, user, isCentralAdmin, isBranchAdmin } = useAuthStore()

  console.log('[ProtectedRoute] isInitialized:', isInitialized, 'isAuthenticated:', isAuthenticated)

  if (!isInitialized) return null

  if (!isAuthenticated) {
    const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
    window.location.href = `${loginUrl}?tab=client`
    return null
  }

  if (requiredRole && user && !requiredRole.includes(user.role)) {
    return <Navigate to="/home" replace />
  }

  if (centralAdminOnly && !isCentralAdmin()) {
    return <Navigate to="/home" replace />
  }

  if (branchAdminOnly && !isBranchAdmin()) {
    return <Navigate to="/home" replace />
  }

  return <>{children}</>
}