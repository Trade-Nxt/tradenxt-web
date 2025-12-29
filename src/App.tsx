import { Routes, Route, Navigate } from 'react-router-dom'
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
import { useAuthStore } from '@/stores/authStore'

function App() {
  const { isAuthenticated } = useAuthStore()

  return (
    <div className="min-h-screen bg-slate-50">
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to="/home" replace /> : <LoginPage />} />
        <Route path="/home" element={isAuthenticated ? <HomePage /> : <Navigate to="/login" replace />} />
        <Route path="/products" element={isAuthenticated ? <ProductsPage /> : <Navigate to="/login" replace />} />
        <Route path="/product/:id" element={isAuthenticated ? <ProductDetailPage /> : <Navigate to="/login" replace />} />
        <Route path="/cart" element={isAuthenticated ? <CartPage /> : <Navigate to="/login" replace />} />
        <Route path="/checkout" element={isAuthenticated ? <CheckoutPage /> : <Navigate to="/login" replace />} />
        <Route path="/orders" element={isAuthenticated ? <OrdersPage /> : <Navigate to="/login" replace />} />
        <Route path="/orders/:id" element={isAuthenticated ? <OrderDetailPage /> : <Navigate to="/login" replace />} />
        <Route path="/branches" element={isAuthenticated ? <BranchesPage /> : <Navigate to="/login" replace />} />
        <Route path="/branches/create" element={isAuthenticated ? <CreateBranchPage /> : <Navigate to="/login" replace />} />
        <Route path="/branches/:id/budget" element={isAuthenticated ? <ManageBranchBudgetPage /> : <Navigate to="/login" replace />} />
        <Route path="/branches/:id/users" element={isAuthenticated ? <BranchUsersPage /> : <Navigate to="/login" replace />} />
        <Route path="/manage-users" element={isAuthenticated ? <ManageUsersPage /> : <Navigate to="/login" replace />} />
        <Route path="/create-user" element={isAuthenticated ? <CreateUserPage /> : <Navigate to="/login" replace />} />
        <Route path="/pending-approvals" element={isAuthenticated ? <PendingApprovalsPage /> : <Navigate to="/login" replace />} />
        <Route path="/analytics" element={isAuthenticated ? <AnalyticsPage /> : <Navigate to="/login" replace />} />
        <Route path="/budget-overview" element={isAuthenticated ? <BudgetOverviewPage /> : <Navigate to="/login" replace />} />
        <Route path="/branch-budget" element={isAuthenticated ? <BranchBudgetPage /> : <Navigate to="/login" replace />} />
        <Route path="/invoices" element={isAuthenticated ? <InvoicesPage /> : <Navigate to="/login" replace />} />
        <Route path="/invoices/:id" element={isAuthenticated ? <InvoiceDetailPage /> : <Navigate to="/login" replace />} />
        <Route path="/" element={<Navigate to={isAuthenticated ? "/home" : "/login"} replace />} />
      </Routes>
    </div>
  )
}

export default App