import { ShoppingCart, User, LogOut, Package, Building2, CheckCircle, Wallet, FileText } from 'lucide-react';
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
    <header className="bg-[#0f172a] border-b border-gray-800 sticky top-0 z-50 shadow-lg">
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
              className="h-12 w-auto object-contain brightness-0 invert"
            />
          </div>

          {/* Center Info */}
          <div className="flex items-center gap-3 flex-1 justify-center">
            {user?.companyName && (
              <span className="text-sm text-gray-300 bg-gray-800 px-3 py-1 rounded-md">
                {user.companyName}
              </span>
            )}
            {isMainAdmin() && (
              <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded font-medium">Main Admin</span>
            )}
            {isBranchUser() && (
              <span className="text-xs bg-green-600 text-white px-2 py-1 rounded font-medium">Branch User</span>
            )}
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-4">
            {/* Cart */}
            <button
              onClick={() => navigate('/cart')}
              className="relative text-gray-300 hover:text-white transition-colors duration-150"
            >
              <ShoppingCart className="w-5 h-5" />
              {getTotalItems() > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-blue-600 text-white text-xs font-semibold rounded-full w-5 h-5 flex items-center justify-center">
                  {getTotalItems()}
                </span>
              )}
            </button>

            {/* User Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 text-gray-300 hover:text-white transition-colors duration-150"
              >
                <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
              </button>

              {showDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg py-1">
                  {/* User Info */}
                  <div className="px-4 py-3 border-b border-gray-200">
                    <p className="text-sm font-semibold text-gray-900">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{user?.email}</p>
                  </div>

                  {/* Main Admin Menu */}
                  {isMainAdmin() && (
                    <>
                      <button
                        onClick={() => {
                          navigate('/branches');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
                      >
                        <Building2 className="w-4 h-4" />
                        Manage Branches
                      </button>
                      <button
                        onClick={() => {
                          navigate('/pending-approvals');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Pending Approvals
                      </button>
                      <button
                        onClick={() => {
                          navigate('/budget-overview');
                          setShowDropdown(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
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
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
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
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
                  >
                    <Package className="w-4 h-4" />
                    My Orders
                  </button>
                  <button
                    onClick={() => {
                      navigate('/invoices');
                      setShowDropdown(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150"
                  >
                    <FileText className="w-4 h-4" />
                    Invoices
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-50 flex items-center gap-2 transition-colors duration-150 border-t border-gray-200"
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
