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

  console.log('[ProtectedRoute] Check:', {
    isAuthenticated,
    hasToken,
    userRole: user?.role,
    userEmail: user?.email,
    localStorageAuthToken: !!localStorage.getItem('authToken'),
    localStorageAuthStorage: !!localStorage.getItem('auth-storage'),
    path: window.location.pathname
  })

  if (!hasToken) {
    console.log('[ProtectedRoute] ❌ REDIRECTING TO LOGIN — no token found')
    const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
    window.location.href = `${loginUrl}?tab=client`
    return null
  }

  // Check role-based access
  if (requiredRole && user && !requiredRole.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="p-8 text-center bg-white rounded-xl shadow-lg max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">You don't have permission to access this page.</p>
          <a href="/home" className="text-primary-600 hover:text-primary-700 font-medium">
            Return to Dashboard
          </a>
        </div>
      </div>
    )
  }

  // Check Central Admin only access
  if (centralAdminOnly && !isCentralAdmin()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="p-8 text-center bg-white rounded-xl shadow-lg max-w-md">
          <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Central Admin Access Required</h2>
          <p className="text-gray-600 mb-4">This feature is only available to Central Administrators.</p>
          <a href="/home" className="text-primary-600 hover:text-primary-700 font-medium">
            Return to Dashboard
          </a>
        </div>
      </div>
    )
  }

  // Check Branch Admin only access
  if (branchAdminOnly && !isBranchAdmin()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="p-8 text-center bg-white rounded-xl shadow-lg max-w-md">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Branch Admin Access Required</h2>
          <p className="text-gray-600 mb-4">This feature is only available to Branch Administrators.</p>
          <a href="/home" className="text-primary-600 hover:text-primary-700 font-medium">
            Return to Dashboard
          </a>
        </div>
      </div>
    )
  }

  return <>{children}</>
}