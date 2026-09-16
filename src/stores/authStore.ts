import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService } from '@/services/auth.service'
import api from '@/services/api'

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
  token: string | null
  isAuthenticated: boolean
  isInitialized: boolean
  login: (email: string, password: string, loginType?: string) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => void
  refreshBYVStatus: () => Promise<void>
  isCentralAdmin: () => boolean
  isBranchAdmin: () => boolean
  isHQAdmin: () => boolean
  canManageBranches: () => boolean
  canApprove: () => boolean
  isBYVEnabled: () => boolean
  // Legacy aliases for backward compatibility
  isMainAdmin: () => boolean
  isBranchUser: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isInitialized: false,

      login: async (email: string, password: string, loginType?: string) => {
        try {
          const response = await authService.login({ email, password, loginType })
          const user = response.data.user
          const token = response.data.accessToken || response.data.token
          localStorage.setItem('authToken', token)
          sessionStorage.setItem('authToken', token)
          set({
            user: {
              ...user,
              userType: user.userType || user.role,
              branchId: user.branchId || null,
              canApproveOrders: user.canApproveOrders || false,
              canCreateBranches: user.canCreateBranches || false,
              byvEnabled: user.byvEnabled || false,
              companyName: user.companyName || null,
              branchName: user.branchName || null,
              clientHandle: user.clientHandle || null,
              logoUrl: user.logoUrl || null
            },
            token,
            isAuthenticated: true,
            isInitialized: true
          })
        } catch (error) {
          throw error
        }
      },

          logout: async () => {
        const { role } = useAuthStore.getState().user || {}
        try {
          await api.post('/auth/logout')
        } catch { /* non-fatal */ }
        sessionStorage.removeItem('auth-storage')
        sessionStorage.removeItem('authToken')
        localStorage.removeItem('auth-storage')
        localStorage.removeItem('authToken')
        localStorage.removeItem('user')
        set({ user: null, token: null, isAuthenticated: false, isInitialized: true })
        const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175'
        const loginType = role === 'central_admin' ? 'central' : role === 'branch_admin' ? 'branch' : 'cxo'
        window.location.href = `${loginUrl}/client-login?loginType=${loginType}`
      },

      // Reads auth state written by processToken.ts (localStorage) and marks store as initialized
      checkAuth: () => {
        const stored = localStorage.getItem('auth-storage')
        if (stored) {
          try {
            const parsed = JSON.parse(stored)
            const { user, token, isAuthenticated } = parsed?.state || {}
            if (isAuthenticated && token && user) {
              set({ user, token, isAuthenticated: true, isInitialized: true })
              return
            }
          } catch { /* fall through */ }
        }
        const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken')
        if (token) {
          const userRaw = localStorage.getItem('user')
          const user = userRaw ? (() => { try { return JSON.parse(userRaw) } catch { return null } })() : null
          set({ token, isAuthenticated: true, isInitialized: true, ...(user ? { user } : {}) })
        } else {
          set({ isInitialized: true })
        }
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
    {
      name: 'auth-storage',
      storage: {
        getItem: (k) => {
          // prefer localStorage (written by processToken.ts on redirect from login)
          const v = localStorage.getItem(k) || sessionStorage.getItem(k)
          return v ? JSON.parse(v) : null
        },
        setItem: (k, v) => {
          localStorage.setItem(k, JSON.stringify(v))
          sessionStorage.setItem(k, JSON.stringify(v))
        },
        removeItem: (k) => {
          localStorage.removeItem(k)
          sessionStorage.removeItem(k)
        }
      },
      onRehydrateStorage: () => (state) => {
        if (state) state.isInitialized = true
      }
    }
  )
)
