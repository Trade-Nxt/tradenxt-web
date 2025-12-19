import { ShoppingCart, User, LogOut, Package, Building2, CheckCircle, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useState, useRef, useEffect } from 'react';

export default function Header() {
  const navigate = useNavigate();
  const { getTotalItems } = useCartStore();
  const { user, logout, isMainAdmin, isBranchUser } = useAuthStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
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
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16">
        <div className="flex items-center justify-between gap-6 h-full">
          {/* Logo */}
          <div 
            className="cursor-pointer flex-shrink-0"
            onClick={() => navigate('/home')}
          >
            <img 
              src="/images/logo.png" 
              alt="TradeNXT" 
              className="h-12 w-auto object-contain"
            />
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search products..."
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent"
            />
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-4">
            {/* Cart */}
            <button
              onClick={() => navigate('/cart')}
              className="relative text-slate-700 hover:text-brand-blue transition-colors duration-150"
            >
              <ShoppingCart className="w-5 h-5" />
              {getTotalItems() > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-brand-gold text-brand-navy text-xs font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
            </button>

            {/* User Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="text-slate-700 hover:text-brand-blue transition-colors duration-150"
              >
                <User className="w-5 h-5" />
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-lg shadow-hover py-1">
                  {/* User Info */}
                  <div className="px-4 py-2 border-b border-slate-200">
                    <p className="text-sm font-medium text-brand-navy">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-slate-500">{user?.email}</p>
                    {isMainAdmin() && (
                      <span className="inline-block mt-1 text-xs bg-brand-blue text-white px-2 py-0.5 rounded">Main Admin</span>
                    )}
                    {isBranchUser() && (
                      <span className="inline-block mt-1 text-xs bg-brand-gold text-brand-navy px-2 py-0.5 rounded">Branch User</span>
                    )}
                  </div>

                  {/* Main Admin Menu */}
                  {isMainAdmin() && (
                    <>
                      <button
                        onClick={() => {
                          navigate('/branches');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                      >
                        <Building2 className="w-4 h-4" />
                        Manage Branches
                      </button>
                      <button
                        onClick={() => {
                          navigate('/pending-approvals');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Pending Approvals
                      </button>
                      <button
                        onClick={() => {
                          navigate('/budget-overview');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                      >
                        <Wallet className="w-4 h-4" />
                        Budget Overview
                      </button>
                    </>
                  )}

                  {/* Branch User Menu */}
                  {isBranchUser() && (
                    <button
                      onClick={() => {
                        navigate('/branch-budget');
                        setShowDropdown(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                    >
                      <Wallet className="w-4 h-4" />
                      My Budget
                    </button>
                  )}

                  {/* Common Menu */}
                  <button
                    onClick={() => {
                      navigate('/orders');
                      setShowDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                  >
                    <Package className="w-4 h-4" />
                    My Orders
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-error-600 hover:bg-slate-100 flex items-center gap-2 transition-colors duration-150"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
