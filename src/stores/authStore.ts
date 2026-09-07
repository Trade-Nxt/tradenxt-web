import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { signOut } from 'aws-amplify/auth'
import api from '@/services/api'

export const getCognitoToken = async (): Promise<string | null> => {
  // Use server JWT stored after cognitoLogin exchange
  const stored = sessionStorage.getItem('auth-storage') || localStorage.getItem('auth-storage')
  if (stored) {
    try {
      const parsed = JSON.parse(stored)
      const token = parsed?.state?.token
      if (token) return token
    } catch { /* fall through */ }
  }
  return null
}

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  displayRole?: string
  customerId: string
  userType?: 'central_admin' | 'branch_admin'
  branchId?: string
  canApproveOrders?: boolean
  canCreateBranches?: boolean
  byvEnabled?: boolean
  companyName?: string
  branchName?: string
  clientHandle?: string | null
  logoUrl?: string | null
  profileImage?: string | null
}

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isInitialized: boolean
  checkAuth: () => void
  logout: () => void
  refreshBYVStatus: () => Promise<void>
  isCentralAdmin: () => boolean
  isBranchAdmin: () => boolean
  isHQAdmin: () => boolean
  canManageBranches: () => boolean
  canApprove: () => boolean
  isBYVEnabled: () => boolean
  isMainAdmin: () => boolean
  isBranchUser: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isInitialized: false,

      checkAuth: () => {
        // If already initialized (e.g. by processToken.ts), do nothing
        const current = useAuthStore.getState()
        if (current.isInitialized) return
        // Check storage for existing auth state
        const stored = localStorage.getItem('auth-storage') || sessionStorage.getItem('auth-storage')
        if (stored) {
          try {
            const parsed = JSON.parse(stored)
            const state = parsed?.state
            if (state?.token && state?.isAuthenticated && state?.user) {
              set({ user: state.user, isAuthenticated: true, isInitialized: true })
              return
            }
          } catch { /* fall through */ }
        }
        set({ isInitialized: true })
      },

      logout: () => {
        const role = useAuthStore.getState().user?.role
        signOut().catch(() => {})
        sessionStorage.removeItem('auth-storage')
        localStorage.removeItem('auth-storage')
        localStorage.removeItem('user')
        set({ user: null, isAuthenticated: false })
        const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
        const loginType = role === 'central_admin' ? 'central' : role === 'branch_admin' ? 'branch' : 'cxo'
        window.location.href = `${loginUrl}/client-login?loginType=${loginType}`
      },

      // Calls /auth/me to get the live byvEnabled value from DB — used on page load and route changes
      refreshBYVStatus: async () => {
        try {
          const res = await api.get('/auth/me')
          const freshUser = res.data.user
          if (freshUser) {
            set(state => ({
              user: state.user ? {
                ...state.user,
                firstName: freshUser.firstName || state.user.firstName,
                lastName: freshUser.lastName || state.user.lastName,
                profileImage: freshUser.profileImage ?? state.user.profileImage ?? null,
                byvEnabled: freshUser.byvEnabled || false,
                companyName: freshUser.companyName || state.user.companyName || null,
                branchName: freshUser.branchName || state.user.branchName || null,
                clientHandle: freshUser.clientHandle ?? state.user.clientHandle ?? null,
                logoUrl: freshUser.logoUrl ?? state.user.logoUrl ?? null
              } : null
            }))
          }
        } catch { /* silent — don't log out on failure */ }
      },
      
      isCentralAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'central_admin'
      },
      
      isBranchAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'branch_admin'
      },
      
      canManageBranches: () => {
        const state = useAuthStore.getState()
        return state.user?.canCreateBranches === true || 
               state.user?.role === 'central_admin'
      },
      
      canApprove: () => {
        const state = useAuthStore.getState()
        return state.user?.canApproveOrders === true || 
               state.user?.role === 'central_admin'
      },
      
      // HQ central admin = central_admin with no branchId
      isHQAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'central_admin' && !state.user?.branchId
      },

      // Legacy aliases for backward compatibility
      isMainAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'central_admin' && !state.user?.branchId
      },
      
      isBranchUser: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'branch_admin'
      },

      isBYVEnabled: () => {
        const state = useAuthStore.getState()
        return state.user?.byvEnabled === true
      }
    }),
    { name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated, token: (state as any).token }),
      storage: {
      getItem: (k) => {
        // Try sessionStorage first (current tab), fall back to localStorage (cross-tab)
        const v = sessionStorage.getItem(k) || localStorage.getItem(k);
        return v ? JSON.parse(v) : null;
      },
      setItem: (k, v) => {
        const s = JSON.stringify(v);
        sessionStorage.setItem(k, s);
        localStorage.setItem(k, s);
      },
      removeItem: (k) => {
        sessionStorage.removeItem(k);
        localStorage.removeItem(k);
      }
    } }
  )
)