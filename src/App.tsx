import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import NavigationProgress from '@/components/NavigationProgress'
import LoginPage from '@/pages/LoginPage'
import HomePage from '@/pages/HomePage'
import ProductsPage from '@/pages/ProductsPage'
import CartPage from '@/pages/CartPage'
import CheckoutPage from '@/pages/CheckoutPage'
import OrdersPage from '@/pages/OrdersPage'
import OrderDetailPage from '@/pages/OrderDetailPage'
import ProductDetailPage from '@/pages/ProductDetailPage'
import BranchesPage from '@/pages/BranchesPage'
import CreateBranchPage from '@/pages/CreateBranchPage'
import PendingApprovalsPage from '@/pages/PendingApprovalsPage'
import BudgetOverviewPage from '@/pages/BudgetOverviewPage'
import BranchBudgetPage from '@/pages/BranchBudgetPage'
import ManageBranchBudgetPage from '@/pages/ManageBranchBudgetPage'
import BranchUsersPage from '@/pages/BranchUsersPage'
import InvoicesPage from '@/pages/InvoicesPage'
import InvoiceDetailPage from '@/pages/InvoiceDetailPage'
import ManageUsersPage from '@/pages/ManageUsersPage'
import CreateUserPage from '@/pages/CreateUserPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import BulkUploadPage from '@/pages/BulkUploadPage'
import DeliveryChallanPage from '@/pages/DeliveryChallanPage'
import HelpSupportPage from '@/pages/HelpSupportPage'
import MyRateCardsPage from '@/pages/MyRateCardsPage'
import MyVendorsPage from '@/pages/MyVendorsPage'
import MyVendorMappingPage from '@/pages/MyVendorMappingPage'
import MyVendorEditPage from '@/pages/MyVendorEditPage'
import VendorConfigurationsPage from '@/pages/VendorConfigurationsPage'
import VendorApprovalQueuePage from '@/pages/VendorApprovalQueuePage'
import VendorOnboardingRequestsPage from '@/pages/VendorOnboardingRequestsPage'
import RateCardApprovalsPage from '@/pages/RateCardApprovalsPage'
import { useAuthStore } from '@/stores/authStore'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import api from '@/services/api'

function App() {
  const { isAuthenticated, user } = useAuthStore()
  const [hydrated, setHydrated] = useState(false)

  // Wait for zustand to hydrate from localStorage
  useEffect(() => {
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      const state = useAuthStore.getState()
      console.log('[App] Zustand hydration complete:', {
        isAuthenticated: state.isAuthenticated,
        hasUser: !!state.user,
        userRole: state.user?.role,
        userEmail: state.user?.email,
        hasToken: !!state.token
      })
      setHydrated(true)
    })
    // If already hydrated
    if (useAuthStore.persist.hasHydrated()) {
      const state = useAuthStore.getState()
      console.log('[App] Zustand already hydrated:', {
        isAuthenticated: state.isAuthenticated,
        hasUser: !!state.user,
        userRole: state.user?.role,
        userEmail: state.user?.email,
        hasToken: !!state.token
      })
      setHydrated(true)
    }
    return unsub
  }, [])

  // Fetch full user profile if authenticated but user data is incomplete
  useEffect(() => {
    if (!hydrated) return
    const state = useAuthStore.getState()
    if (state.isAuthenticated && state.token && (!state.user?.email)) {
      api.get('/auth/me').then(res => {
        const user = res.data.user
        if (user) {
          useAuthStore.setState({ user })
        }
      }).catch(() => {})
    }
  }, [hydrated])

  // Don't render routes until hydration is complete
  if (!hydrated) {
    return null
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <NavigationProgress />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={isAuthenticated ? <Navigate to="/home" replace /> : <LoginPage />} />
        
        {/* Common Routes - All authenticated users */}
        <Route path="/home" element={
          <ProtectedRoute><HomePage /></ProtectedRoute>
        } />
        <Route path="/products" element={
          <ProtectedRoute><ProductsPage /></ProtectedRoute>
        } />
        <Route path="/product/:id" element={
          <ProtectedRoute><ProductDetailPage /></ProtectedRoute>
        } />
        <Route path="/cart" element={
          <ProtectedRoute><CartPage /></ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute><CheckoutPage /></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><OrdersPage /></ProtectedRoute>
        } />
        <Route path="/orders/:id" element={
          <ProtectedRoute><OrderDetailPage /></ProtectedRoute>
        } />
        <Route path="/invoices" element={
          <ProtectedRoute><InvoicesPage /></ProtectedRoute>
        } />
        <Route path="/invoices/:id" element={
          <ProtectedRoute><InvoiceDetailPage /></ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute><AnalyticsPage /></ProtectedRoute>
        } />
        {/* <Route path="/my-rate-cards" element={
          <ProtectedRoute><MyRateCardsPage /></ProtectedRoute>
        } /> */} {/* temporarily disabled */}
        
        {/* Central Admin Only Routes */}
        <Route path="/branches" element={
          <ProtectedRoute centralAdminOnly><BranchesPage /></ProtectedRoute>
        } />
        <Route path="/branches/create" element={
          <ProtectedRoute centralAdminOnly><CreateBranchPage /></ProtectedRoute>
        } />
        <Route path="/branches/:id/budget" element={
          <ProtectedRoute centralAdminOnly><ManageBranchBudgetPage /></ProtectedRoute>
        } />
        <Route path="/branches/:id/users" element={
          <ProtectedRoute centralAdminOnly><BranchUsersPage /></ProtectedRoute>
        } />
        <Route path="/bulk-upload" element={
          <ProtectedRoute centralAdminOnly><BulkUploadPage /></ProtectedRoute>
        } />
        <Route path="/manage-users" element={
          <ProtectedRoute centralAdminOnly><ManageUsersPage /></ProtectedRoute>
        } />
        <Route path="/create-user" element={
          <ProtectedRoute centralAdminOnly><CreateUserPage /></ProtectedRoute>
        } />
        <Route path="/pending-approvals" element={
          <ProtectedRoute centralAdminOnly><PendingApprovalsPage /></ProtectedRoute>
        } />
        <Route path="/budget-overview" element={
          <ProtectedRoute centralAdminOnly><BudgetOverviewPage /></ProtectedRoute>
        } />
        
        {/* Branch Admin Only Routes */}
        <Route path="/branch-budget" element={
          <ProtectedRoute branchAdminOnly><BranchBudgetPage /></ProtectedRoute>
        } />
        <Route path="/challans/:id" element={
          <ProtectedRoute><DeliveryChallanPage /></ProtectedRoute>
        } />
        <Route path="/orders/:orderId/challan" element={
          <ProtectedRoute><DeliveryChallanPage /></ProtectedRoute>
        } />
        
        {/* BYV Routes — Central Admin only, only when byvEnabled */}
        <Route path="/my-vendors" element={
          <ProtectedRoute centralAdminOnly><MyVendorsPage /></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/mapping" element={
          <ProtectedRoute centralAdminOnly><MyVendorMappingPage /></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/edit" element={
          <ProtectedRoute centralAdminOnly><MyVendorEditPage /></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/configurations" element={
          <ProtectedRoute centralAdminOnly><VendorConfigurationsPage /></ProtectedRoute>
        } />
        <Route path="/vendor-approval-queue" element={
          <ProtectedRoute centralAdminOnly><VendorApprovalQueuePage /></ProtectedRoute>
        } />
        <Route path="/vendor-onboarding-requests" element={
          <ProtectedRoute centralAdminOnly><VendorOnboardingRequestsPage /></ProtectedRoute>
        } />
        <Route path="/rate-card-approvals" element={
          <ProtectedRoute centralAdminOnly><RateCardApprovalsPage /></ProtectedRoute>
        } />

        {/* Default Route */}
        <Route path="/help-support" element={<HelpSupportPage />} />
        <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"} replace />} />
      </Routes>
    </div>
  )
}

export default App