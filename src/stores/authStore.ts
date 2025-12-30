import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService } from '@/services/auth.service'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  customerId: string
  userType?: 'main_admin' | 'branch_user'
  branchId?: string
  canApproveOrders?: boolean
  canCreateBranches?: boolean
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isMainAdmin: () => boolean
  isBranchUser: () => boolean
  canManageBranches: () => boolean
  canApprove: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      
      login: async (email: string, password: string) => {
        try {
          const response = await authService.login({ email, password })
          const user = response.data.data.user
          set({
            user: {
              ...user,
              userType: user.userType || 'main_admin',
              branchId: user.branchId || null,
              canApproveOrders: user.canApproveOrders || false,
              canCreateBranches: user.canCreateBranches || false
            },
            token: response.data.data.accessToken || response.data.data.token,
            isAuthenticated: true
          })
        } catch (error) {
          throw error
        }
      },
      
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false })
      },
      
      isMainAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.userType === 'main_admin'
      },
      
      isBranchUser: () => {
        const state = useAuthStore.getState()
        return state.user?.userType === 'branch_user'
      },
      
      canManageBranches: () => {
        const state = useAuthStore.getState()
        return state.user?.canCreateBranches === true || state.user?.userType === 'main_admin'
      },
      
      canApprove: () => {
        const state = useAuthStore.getState()
        return state.user?.canApproveOrders === true || state.user?.userType === 'main_admin'
      }
    }),
    { name: 'auth-storage' }
  )
)