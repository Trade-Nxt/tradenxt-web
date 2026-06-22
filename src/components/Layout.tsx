import { Link, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { Package, LogOut } from 'lucide-react'

export default function Layout() {
  const { user, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/catalog" className="flex items-center space-x-2">
            <Package className="w-8 h-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">TradeNXT ™</span>
          </Link>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700">{user?.firstName}</span>
            <button onClick={handleLogout} className="text-sm text-gray-700 hover:text-blue-600">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  )
}