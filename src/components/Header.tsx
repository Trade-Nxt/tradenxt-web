import { ShoppingCart, User, LogOut, Package, Building2, CheckCircle, Wallet, FileText, Bell, Search, Menu, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useState, useRef, useEffect } from 'react';

export default function Header() {
  const navigate = useNavigate();
  const { getTotalItems } = useCartStore();
  const { user, logout, isMainAdmin, isBranchUser } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Enterprise Header */}
      <header className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border-b border-blue-100 sticky top-0 z-50 shadow-sm backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Brand */}
            <div className="flex items-center gap-8">
              <div 
                className="cursor-pointer flex items-center gap-3 group"
                onClick={() => navigate('/home')}
              >
                <div className="relative">
                  <img 
                    src="/images/logo.png" 
                    alt="TradeNXT" 
                    className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
                {/* Commented out text branding to keep only logo */}
                {/* <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-slate-900 tracking-tight">TradeNXT</h1>
                  <p className="text-xs text-slate-500 -mt-1">Enterprise Platform</p>
                </div> */}
              </div>
              
              {/* Navigation Menu */}
              <nav className="hidden lg:flex items-center space-x-1">
                <button
                  onClick={() => navigate('/home')}
                  className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors duration-150"
                >
                  Dashboard
                </button>
                <button
                  onClick={() => navigate('/products')}
                  className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors duration-150"
                >
                  Products
                </button>
                <button
                  onClick={() => navigate('/orders')}
                  className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors duration-150"
                >
                  Orders
                </button>
                {isMainAdmin() && (
                  <div className="relative group">
                    <button className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-white/50 rounded-md transition-colors duration-150">
                      Management
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-300 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                      <button
                        onClick={() => navigate('/branches')}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 first:rounded-t-lg"
                      >
                        Branches
                      </button>
                      <button
                        onClick={() => navigate('/manage-users')}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Manage Users
                      </button>
                      <button
                        onClick={() => navigate('/budget-overview')}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Budget Overview
                      </button>
                      <button
                        onClick={() => navigate('/pending-approvals')}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 last:rounded-b-lg"
                      >
                        Approvals
                      </button>
                    </div>
                  </div>
                )}
              </nav>
            </div>

            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-md mx-8">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search products, orders..."
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-slate-50 focus:bg-white transition-colors duration-150"
                />
              </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center gap-3">
              {/* Company Info */}
              {user?.companyName && (
                <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-slate-700">{user.companyName}</span>
                </div>
              )}
              
              {/* Role Badge */}
              {isMainAdmin() && (
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 text-xs font-medium bg-primary-100 text-primary-800 rounded-full">
                  Central Admin
                </span>
              )}
              {isBranchUser() && (
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 text-xs font-medium bg-success-100 text-success-800 rounded-full">
                  Branch User
                </span>
              )}

              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150"
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                </button>
                
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg">
                    <div className="p-4 border-b border-slate-200">
                      <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                    </div>
                    <div className="p-2">
                      <div className="p-3 hover:bg-slate-50 rounded-md cursor-pointer">
                        <p className="text-sm text-slate-900">New order requires approval</p>
                        <p className="text-xs text-slate-500 mt-1">2 minutes ago</p>
                      </div>
                      <div className="p-3 hover:bg-slate-50 rounded-md cursor-pointer">
                        <p className="text-sm text-slate-900">Budget threshold reached</p>
                        <p className="text-xs text-slate-500 mt-1">1 hour ago</p>
                      </div>
                    </div>
                    <div className="p-3 border-t border-slate-200">
                      <button className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                        View all notifications
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Cart */}
              <button
                onClick={() => navigate('/cart')}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150"
              >
                <ShoppingCart className="w-5 h-5" />
                {getTotalItems() > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-xs font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                    {getTotalItems()}
                  </span>
                )}
              </button>

              {/* User Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-2 p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                    {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                  </div>
                  <ChevronDown className="w-4 h-4 hidden sm:block" />
                </button>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg">
                    {/* User Info */}
                    <div className="p-4 border-b border-slate-200">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white font-medium">
                          {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{user?.firstName} {user?.lastName}</p>
                          <p className="text-xs text-slate-500">{user?.email}</p>
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="p-2">
                      {/* Main Admin Menu */}
                      {isMainAdmin() && (
                        <>
                          <button
                            onClick={() => {
                              navigate('/branches');
                              setShowDropdown(false);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                          >
                            <Building2 className="w-4 h-4 text-slate-500" />
                            Manage Branches
                          </button>
                          <button
                            onClick={() => {
                              navigate('/pending-approvals');
                              setShowDropdown(false);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                          >
                            <CheckCircle className="w-4 h-4 text-slate-500" />
                            Pending Approvals
                          </button>
                          <button
                            onClick={() => {
                              navigate('/budget-overview');
                              setShowDropdown(false);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                          >
                            <Wallet className="w-4 h-4 text-slate-500" />
                            Budget Overview
                          </button>
                          <div className="my-2 border-t border-slate-200"></div>
                        </>
                      )}

                      {/* Branch User Menu */}
                      {isBranchUser() && (
                        <>
                          <button
                            onClick={() => {
                              navigate('/branch-budget');
                              setShowDropdown(false);
                            }}
                            className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                          >
                            <Wallet className="w-4 h-4 text-slate-500" />
                            My Budget
                          </button>
                          <div className="my-2 border-t border-slate-200"></div>
                        </>
                      )}

                      {/* Common Menu */}
                      <button
                        onClick={() => {
                          navigate('/orders');
                          setShowDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                      >
                        <Package className="w-4 h-4 text-slate-500" />
                        My Orders
                      </button>
                      <button
                        onClick={() => {
                          navigate('/invoices');
                          setShowDropdown(false);
                        }}
                        className="w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 rounded-md flex items-center gap-3 transition-colors duration-150"
                      >
                        <FileText className="w-4 h-4 text-slate-500" />
                        Invoices
                      </button>
                    </div>
                    
                    {/* Logout */}
                    <div className="p-2 border-t border-slate-200">
                      <button
                        onClick={handleLogout}
                        className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 rounded-md flex items-center gap-3 transition-colors duration-150"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Mobile Menu Button */}
              <button className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg">
                <Menu className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
