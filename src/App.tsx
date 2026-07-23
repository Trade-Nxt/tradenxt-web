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
import ManageHQBudgetPage from '@/pages/ManageHQBudgetPage'
import BranchCentralAdminBudgetPage from '@/pages/BranchCentralAdminBudgetPage'
import BranchUsersPage from '@/pages/BranchUsersPage'
import InvoicesPage from '@/pages/InvoicesPage'
import InvoiceDetailPage from '@/pages/InvoiceDetailPage'
import PaymentsPage from '@/pages/PaymentsPage'
import PaymentReceiptPage from '@/pages/PaymentReceiptPage'
import WalletPage from '@/pages/WalletPage'
import TransactionsPage from '@/pages/TransactionsPage'
import ManageUsersPage from '@/pages/ManageUsersPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import ProfilePage from '@/pages/ProfilePage'
// import ChatPage from '@/pages/ChatPage'
import BulkUploadPage from '@/pages/BulkUploadPage'
import DeliveryChallanPage from '@/pages/DeliveryChallanPage'

import MyRateCardsPage from '@/pages/MyRateCardsPage'
import MyVendorsPage from '@/pages/MyVendorsPage'
import MyVendorMappingPage from '@/pages/MyVendorMappingPage'
import MyVendorEditPage from '@/pages/MyVendorEditPage'
import VendorConfigurationsPage from '@/pages/VendorConfigurationsPage'
import VendorApprovalQueuePage from '@/pages/VendorApprovalQueuePage'
import VendorOnboardingRequestsPage from '@/pages/VendorOnboardingRequestsPage'
import RateCardApprovalsPage from '@/pages/RateCardApprovalsPage'
import CXODashboardPage from '@/pages/CXODashboardPage'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { useAuthStore } from '@/stores/authStore'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import api from '@/services/api'

function AppLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>
}

function App() {
  const { isAuthenticated, user } = useAuthStore()
  const [hydrated, setHydrated] = useState(false)

  // Ingest token from URL when arriving from tradenxt-login
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tokenFromUrl = params.get('token')
    if (tokenFromUrl) {
      const userParam = params.get('user')
      let userData: any = null
      if (userParam) {
        try {
          userData = JSON.parse(atob(userParam))
        } catch {
          // malformed base64 or JSON — proceed without user data
        }
      }
      localStorage.setItem('authToken', tokenFromUrl)
      useAuthStore.setState({
        token: tokenFromUrl,
        isAuthenticated: true,
        ...(userData ? { user: userData } : {})
      })
      window.history.replaceState({}, document.title, window.location.pathname)
    }
  }, [])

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
        <Route path="/cxodashboard" element={<CXODashboardPage />} />
        
        {/* Common Routes - All authenticated users */}
        <Route path="/home" element={
          <ProtectedRoute><AppLayout><HomePage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/products" element={
          <ProtectedRoute><AppLayout><ProductsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/product/:id" element={
          <ProtectedRoute><AppLayout><ProductDetailPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/cart" element={
          <ProtectedRoute><AppLayout><CartPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/checkout" element={
          <ProtectedRoute><AppLayout><CheckoutPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><AppLayout><OrdersPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/orders/:id" element={
          <ProtectedRoute><AppLayout><OrderDetailPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/invoices" element={
          <ProtectedRoute><AppLayout><InvoicesPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/invoices/:id" element={
          <ProtectedRoute><AppLayout><InvoiceDetailPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/payments" element={
          <ProtectedRoute centralAdminOnly><AppLayout><PaymentsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/payments/:id" element={
          <ProtectedRoute centralAdminOnly><AppLayout><PaymentReceiptPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/wallet" element={
          <ProtectedRoute centralAdminOnly><AppLayout><WalletPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/transactions" element={
          <ProtectedRoute centralAdminOnly><AppLayout><TransactionsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/analytics" element={
          <ProtectedRoute><AppLayout><AnalyticsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><AppLayout><ProfilePage /></AppLayout></ProtectedRoute>
        } />
        {/* <Route path="/chat" element={
          <ProtectedRoute><AppLayout><ChatPage /></AppLayout></ProtectedRoute>
        } /> */}
        
        {/* Central Admin Only Routes */}
        <Route path="/branches" element={
          <ProtectedRoute centralAdminOnly><AppLayout><BranchesPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/branches/create" element={
          <ProtectedRoute centralAdminOnly><AppLayout><CreateBranchPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/branches/:id/budget" element={
          <ProtectedRoute centralAdminOnly><AppLayout><ManageBranchBudgetPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/branches/:id/users" element={
          <ProtectedRoute centralAdminOnly><AppLayout><BranchUsersPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/bulk-upload" element={
          <ProtectedRoute centralAdminOnly><AppLayout><BulkUploadPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/manage-users" element={
          <ProtectedRoute centralAdminOnly><AppLayout><ManageUsersPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/pending-approvals" element={
          <ProtectedRoute centralAdminOnly><AppLayout><PendingApprovalsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/budget-overview" element={
          <ProtectedRoute centralAdminOnly><AppLayout><BudgetOverviewPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/hq-budget" element={
          <ProtectedRoute centralAdminOnly><AppLayout><ManageHQBudgetPage /></AppLayout></ProtectedRoute>
        } />
        
        {/* Branch Admin Only Routes */}
        <Route path="/branch-budget" element={
          <ProtectedRoute branchAdminOnly><AppLayout><BranchBudgetPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/branch-central-budget" element={
          <ProtectedRoute centralAdminOnly><AppLayout><BranchCentralAdminBudgetPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/challans/:id" element={
          <ProtectedRoute><AppLayout><DeliveryChallanPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/orders/:orderId/challan" element={
          <ProtectedRoute><AppLayout><DeliveryChallanPage /></AppLayout></ProtectedRoute>
        } />
        
        {/* BYV Routes — Central Admin only */}
        <Route path="/my-vendors" element={
          <ProtectedRoute centralAdminOnly><AppLayout><MyVendorsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/mapping" element={
          <ProtectedRoute centralAdminOnly><AppLayout><MyVendorMappingPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/edit" element={
          <ProtectedRoute centralAdminOnly><AppLayout><MyVendorEditPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/my-vendors/:id/configurations" element={
          <ProtectedRoute centralAdminOnly><AppLayout><VendorConfigurationsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/vendor-approval-queue" element={
          <ProtectedRoute centralAdminOnly><AppLayout><VendorApprovalQueuePage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/vendor-onboarding-requests" element={
          <ProtectedRoute centralAdminOnly><AppLayout><VendorOnboardingRequestsPage /></AppLayout></ProtectedRoute>
        } />
        <Route path="/rate-card-approvals" element={
          <ProtectedRoute centralAdminOnly><AppLayout><RateCardApprovalsPage /></AppLayout></ProtectedRoute>
        } />

        {/* Default Route */}
        <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"} replace />} />
      </Routes>
    </div>
  )
}

export default App
