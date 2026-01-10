import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService } from '@/services/auth.service'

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
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  isCentralAdmin: () => boolean
  isBranchAdmin: () => boolean
  canManageBranches: () => boolean
  canApprove: () => boolean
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
      
      login: async (email: string, password: string) => {
        try {
          const response = await authService.login({ email, password })
          const user = response.data.user
          set({
            user: {
              ...user,
              userType: user.userType || 'central_admin',
              branchId: user.branchId || null,
              canApproveOrders: user.canApproveOrders || false,
              canCreateBranches: user.canCreateBranches || false
            },
            token: response.data.accessToken,
            isAuthenticated: true
          })
        } catch (error) {
          throw error
        }
      },
      
      logout: () => {
        set({ user: null, token: null, isAuthenticated: false })
      },
      
      isCentralAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'central_admin' || state.user?.userType === 'central_admin'
      },
      
      isBranchAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'branch_admin' || state.user?.userType === 'branch_admin'
      },
      
      canManageBranches: () => {
        const state = useAuthStore.getState()
        return state.user?.canCreateBranches === true || 
               state.user?.role === 'central_admin' || 
               state.user?.userType === 'central_admin'
      },
      
      canApprove: () => {
        const state = useAuthStore.getState()
        return state.user?.canApproveOrders === true || 
               state.user?.role === 'central_admin' || 
               state.user?.userType === 'central_admin'
      },
      
      // Legacy aliases for backward compatibility
      isMainAdmin: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'central_admin' || state.user?.userType === 'central_admin'
      },
      
      isBranchUser: () => {
        const state = useAuthStore.getState()
        return state.user?.role === 'branch_admin' || state.user?.userType === 'branch_admin'
      }
    }),
    { name: 'auth-storage' }
  )
)