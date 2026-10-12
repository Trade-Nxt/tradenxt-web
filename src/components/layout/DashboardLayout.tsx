import type { ReactNode } from 'react';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home, ShoppingBag, ClipboardList, FileText, TrendingUp,
  Building2, Users, CheckCircle, Wallet, Store, IndianRupee,
  ShoppingCart, Bell, LogOut, Menu, X, ChevronDown, ChevronsLeft,
  Search, Package, CreditCard, History, Sparkles, HelpCircle, Shield, Zap, UserCircle, ScrollText
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import tradenxtLogoWhite from '@/assets/tradenxt-logo-white.svg';
import awsLogo from '@/assets/aws-logo.webp';
import api from '@/services/api';
import { orderService } from '@/services/orderService';
import HelpSupportModal from '@/components/HelpSupportModal';
import ChatWidget from '@/components/ChatWidget';

interface DashboardLayoutProps {
  children: ReactNode;
}

const UPCOMING_FEATURES = [
  'AI Document Verification',
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ products: any[]; orders: any[] }>({ products: [], orders: [] });
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isCentralAdmin, isBranchAdmin, isBYVEnabled, refreshBYVStatus } = useAuthStore();
  const { getTotalItems } = useCartStore();

  const userAvatar = (user as any)?.profileImage || null;
  const notificationRef = useRef<HTMLDivElement>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const upcomingRef = useRef<HTMLDivElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshBYVStatusRef = useRef(refreshBYVStatus);
  refreshBYVStatusRef.current = refreshBYVStatus;

  const navigation = [
    { name: 'Home', href: '/home', icon: Home },
    { name: 'Products', href: '/products', icon: ShoppingBag },
    { name: 'Cart', href: '/cart', icon: ShoppingCart },
    { name: 'Orders', href: '/orders', icon: ClipboardList },
    { name: 'Invoices', href: '/invoices', icon: FileText },
    ...(!isBranchAdmin() ? [
      { name: 'Payments', href: '/payments', icon: CreditCard },
      { name: 'Wallet', href: '/wallet', icon: Wallet },
      { name: 'Transactions', href: '/transactions', icon: History },
    ] : []),
    { name: 'Analytics', href: '/analytics', icon: TrendingUp },
    { name: 'My Rate Cards', href: '/my-rate-cards', icon: IndianRupee },
    // { name: 'NexBot', href: '/chat', icon: Sparkles }, // TEMP DISABLED — model unavailable in prod
  ];

  const isBranchCentralAdmin = isCentralAdmin() && !!user?.branchId;

  const adminNavigation = isCentralAdmin() ? [
    { name: 'Branches', href: '/branches', icon: Building2 },
    { name: 'Users', href: '/manage-users', icon: Users },
    { name: 'Approvals', href: '/pending-approvals', icon: CheckCircle },
    { name: 'Budget', href: isBranchCentralAdmin ? '/branch-central-budget' : '/budget-overview', icon: Wallet },
    ...(isBYVEnabled() ? [
      { name: 'My Vendors', href: '/my-vendors', icon: Store },
      { name: 'Vendor Approvals', href: '/vendor-approval-queue', icon: ClipboardList },
      { name: 'Rate Cards', href: '/rate-card-approvals', icon: IndianRupee },
    ] : []),
    { name: 'Audit Log', href: '/audit-log', icon: ScrollText },
  ] : isBranchAdmin() ? [
    { name: 'My Budget', href: '/branch-budget', icon: Wallet },
  ] : [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Refresh BYV status on route change
  useEffect(() => { refreshBYVStatusRef.current() }, [location.pathname]);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.notifications || []);
      } catch { /* silent */ }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
        setSearchFocused(false);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target as Node)) {
        setShowUserDropdown(false);
      }
      if (upcomingRef.current && !upcomingRef.current.contains(e.target as Node)) {
        setShowUpcoming(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch { /* silent */ }
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const runSearch = useCallback(async (q: string) => {
    if (!q.trim()) { setSearchResults({ products: [], orders: [] }); setShowSearchResults(false); return; }
    setSearchLoading(true);
    try {
      const [productsRes, ordersRes] = await Promise.allSettled([
        api.get('/catalog/products', { params: { limit: 5, search: q } }),
        orderService.getOrders(),
      ]);
      const products = productsRes.status === 'fulfilled'
        ? (productsRes.value.data.products || []).filter((p: any) =>
            p.name?.toLowerCase().includes(q.toLowerCase())
          ).slice(0, 4)
        : [];
      const orders = ordersRes.status === 'fulfilled'
        ? (ordersRes.value.orders || []).filter((o: any) =>
            o.orderNumber?.toLowerCase().includes(q.toLowerCase())
          ).slice(0, 3)
        : [];
      setSearchResults({ products, orders });
      setShowSearchResults(true);
    } catch { /* silent */ }
    finally { setSearchLoading(false); }
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => runSearch(q), 300);
  };

  const handleSearchSelect = (path: string) => {
    setSearchQuery('');
    setShowSearchResults(false);
    setSearchFocused(false);
    navigate(path);
  };

  // Close sidebar on route change only on small screens
  useEffect(() => {
    if (window.innerWidth < 1024) setSidebarOpen(false);
  }, [location.pathname]);

  // const chatPageActive = location.pathname === '/chat';

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* ═══════════════ SIDEBAR ═══════════════ */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-[250px] flex flex-col gradient-sidebar transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-center px-5 py-4 border-b border-white/10 relative">
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute left-4 text-white/40 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <ChevronsLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => navigate('/home')}>
            <img src={tradenxtLogoWhite} alt="TradeNXT ™" className="h-9 w-auto object-contain" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gradient-brand">
              Enterprise Portal
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-hide">
          {navigation.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-white/10 shadow-lg shadow-cyan-500/5'
                    : 'text-white hover:text-white hover:bg-white/10'
                }`}
              >
                <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-br from-cyan-500 to-purple-600 shadow-md shadow-cyan-500/30'
                    : 'bg-white/5 group-hover:bg-white/10'
                }`}>
                  <item.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-white group-hover:text-white'}`} />
                </div>
                <span>{item.name}</span>
                {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />}
              </Link>
            );
          })}

          {/* Admin Section */}
          {adminNavigation.length > 0 && (
            <>
              <div className="pt-4 pb-2 px-3">
                <p className="text-[10px] font-bold text-white/60 uppercase tracking-[0.15em]">Management</p>
              </div>
              {adminNavigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/20 text-white border border-white/10 shadow-lg shadow-purple-500/5'
                        : 'text-white hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-br from-cyan-500 to-purple-600 shadow-md shadow-purple-500/30'
                        : 'bg-white/5 group-hover:bg-white/10'
                    }`}>
                      <item.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-white group-hover:text-white'}`} />
                    </div>
                    <span>{item.name}</span>
                    {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />}
                  </Link>
                );
              })}
            </>
          )}
        </nav>

        {/* User Info */}
        <div className="px-4 py-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 overflow-hidden">
              {userAvatar ? (
                <img src={userAvatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white text-xs font-bold">
                  {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium text-xs truncate">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-white/70 text-[11px] truncate">
                {isCentralAdmin() ? 'Central Admin' : isBranchAdmin() ? 'Branch Admin' : 'User'}
              </p>
            </div>
          </div>
          {isBranchAdmin() && user?.companyName && (
            <div className="mb-3 px-2 py-1.5 bg-white/5 border border-white/10 rounded-lg">
              <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">Company</p>
              <p className="text-[11px] text-white/80 font-medium truncate">{user.companyName}</p>
              {user.branchName && (
                <p className="text-[10px] text-cyan-400/70 truncate mt-0.5">{user.branchName}</p>
              )}
            </div>
          )}
          {isCentralAdmin() && user?.branchId && user?.companyName && (
            <div className="mb-3 px-2 py-1.5 bg-white/5 border border-white/10 rounded-lg">
              <p className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">Company</p>
              <p className="text-[11px] text-white/80 font-medium truncate">{user.companyName}</p>
              {user.branchName && (
                <p className="text-[10px] text-cyan-400/70 truncate mt-0.5">{user.branchName}</p>
              )}
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 text-white/70 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all duration-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ═══════════════ MAIN CONTENT ═══════════════ */}
      <div className={`flex-1 min-h-screen flex flex-col transition-all duration-300 ease-in-out ${sidebarOpen ? 'ml-[250px]' : 'ml-0'}`}>
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-4 px-4 lg:px-6 py-3">
            {/* Hamburger */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Left: Welcome text */}
            <div className="hidden sm:block flex-shrink-0">
              <h2 className="text-xl font-extrabold text-slate-900">
                Welcome back, {user?.firstName}! 👋
              </h2>
            </div>

            {/* Center: Search — absolutely centered in the header */}
            <div className="hidden md:flex flex-1 justify-center px-4">
              <div ref={searchRef} className={`relative flex items-center gap-3 px-5 py-2 rounded-full border transition-all duration-200 w-full max-w-sm ${
                searchFocused ? 'bg-white border-primary/40 shadow-lg ring-2 ring-primary/10' : 'bg-slate-100 border-transparent hover:bg-slate-50 hover:border-slate-200'
              }`}>
              <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => { setSearchFocused(true); if (searchQuery) setShowSearchResults(true); }}
                placeholder="Search for products, orders, invoices..."
                className="bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none border-none shadow-none ring-0 focus:ring-0 focus:outline-none focus:border-none w-full"
              />
              {searchQuery && (
                <button onClick={() => { setSearchQuery(''); setSearchResults({ products: [], orders: [] }); setShowSearchResults(false); }} className="flex-shrink-0">
                  <X className="w-4 h-4 text-slate-400 hover:text-slate-600 transition-colors" />
                </button>
              )}

              {/* Search Results Dropdown */}
              {showSearchResults && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden z-50 animate-slide-down">
                  {searchLoading ? (
                    <div className="px-4 py-3 text-xs text-slate-400 flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      Searching…
                    </div>
                  ) : searchResults.products.length === 0 && searchResults.orders.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-400">No results for "{searchQuery}"</div>
                  ) : (
                    <>
                      {searchResults.products.length > 0 && (
                        <div>
                          <p className="px-4 pt-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Products</p>
                          {searchResults.products.map((p: any) => (
                            <button
                              key={p._id}
                              onClick={() => handleSearchSelect(`/product/${p._id}`)}
                              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left"
                            >
                              <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                                {p.images?.[0]?.url
                                  ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-0.5" />
                                  : <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-800 truncate">{p.name}</p>
                                {p.category?.level1MainCategory && (
                                  <p className="text-[10px] text-slate-400 truncate">{p.category.level1MainCategory}</p>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.orders.length > 0 && (
                        <div className={searchResults.products.length > 0 ? 'border-t border-slate-100' : ''}>
                          <p className="px-4 pt-3 pb-1 text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Orders</p>
                          {searchResults.orders.map((o: any) => (
                            <button
                              key={o._id}
                              onClick={() => handleSearchSelect(`/orders/${o._id}`)}
                              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left"
                            >
                              <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Package className="w-3.5 h-3.5 text-slate-400" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-800">{o.orderNumber}</p>
                                <p className="text-[10px] text-slate-400">{o.items?.length || 0} items · {o.status}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-slate-100 px-4 py-2">
                        <button
                          onClick={() => handleSearchSelect('/products')}
                          className="text-[11px] text-primary font-medium hover:underline transition-colors"
                        >
                          Browse all products →
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            </div>

            {/* Right: actions */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Client Logo — right of search, left of action icons */}
              {user?.logoUrl && (
                <div className="hidden md:flex items-center pr-2">
                  <img
                    src={user.logoUrl}
                    alt={user.companyName || 'Client logo'}
                    className="h-16 w-auto max-w-[140px] object-contain"
                  />
                </div>
              )}
              {/* Upcoming Features */}
              <div ref={upcomingRef} className="relative">
                <button
                  onClick={() => setShowUpcoming(v => !v)}
                  className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-700 transition-all"
                  title="Upcoming Features"
                >
                  <Zap className="w-[18px] h-[18px]" />
                  <span className="absolute -top-1 -right-1 flex items-center justify-center w-3.5 h-3.5 bg-amber-500 text-white text-[9px] font-bold rounded-full">!</span>
                </button>
                {showUpcoming && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 p-3 animate-slide-down">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Upcoming Features</p>
                    <ul className="space-y-1.5">
                      {UPCOMING_FEATURES.map(f => (
                        <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Cart */}
              <button
                onClick={() => navigate('/cart')}
                className="relative p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
              >
                <ShoppingCart className="w-[18px] h-[18px]" />
                {getTotalItems() > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-gradient-to-br from-cyan-500 to-purple-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-md">
                    {getTotalItems()}
                  </span>
                )}
              </button>

              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-slide-down z-50">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                      <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
                      {unreadCount > 0 && (
                        <button onClick={markAllRead} className="text-[11px] text-primary font-semibold hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-slate-400">No notifications</div>
                      ) : notifications.slice(0, 8).map(n => (
                        <div
                          key={n._id}
                          onClick={async () => {
                            // Mark individual notification as read
                            if (!n.isRead) {
                              try {
                                await api.patch(`/notifications/${n._id}/read`);
                                setNotifications(prev => prev.map(x => x._id === n._id ? { ...x, isRead: true } : x));
                              } catch { /* silent */ }
                            }
                            setShowNotifications(false);
                            // Navigate based on itemType
                            if (n.itemId) {
                              if (n.itemType === 'vendor_catalog_request') navigate(`/vendor-onboarding-requests`);
                              else if (n.itemType === 'vendor_order') navigate(`/orders`);
                              else navigate(`/orders/${n.itemId}`);
                            }
                          }}
                          className={`flex gap-3 px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors ${!n.isRead ? 'bg-primary-50/30' : ''}`}
                        >
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs leading-relaxed ${!n.isRead ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{timeAgo(n.createdAt)}</p>
                          </div>
                          {!n.isRead && <div className="w-2 h-2 rounded-full bg-cyan-500 flex-shrink-0 mt-1.5" />}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Divider */}
              <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block" />

              {/* Company Tag for Branch Admin or Branch-level Central Admin */}
              {((isBranchAdmin() || (isCentralAdmin() && user?.branchId)) && user?.companyName) && (
                <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-cyan-50 border border-cyan-200 rounded-lg">
                  <Building2 className="w-3 h-3 text-cyan-600" />
                  <span className="text-[11px] font-semibold text-cyan-700 truncate max-w-[120px]">{user.companyName}</span>
                  {user.branchName && (
                    <>
                      <span className="text-[10px] text-cyan-400">→</span>
                      <span className="text-[10px] text-cyan-600 truncate max-w-[100px]">{user.branchName}</span>
                    </>
                  )}
                </div>
              )}

              {/* User with Dropdown */}
              <div className="relative hidden sm:block" ref={userDropdownRef}>
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center gap-2.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-md overflow-hidden">
                    {userAvatar ? (
                      <img src={userAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white text-[11px] font-bold">
                        {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-semibold text-slate-900 leading-none">{user?.firstName}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-none">
                      {isCentralAdmin() ? 'Central Admin' : isBranchAdmin() ? 'Branch Admin' : 'User'}
                    </p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-50 animate-slide-down">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                      <p className="text-sm font-semibold text-slate-900">{user?.firstName} {user?.lastName}</p>
                      <p className="text-[11px] text-slate-500">{user?.email}</p>
                    </div>
                    <div className="p-1.5">
                      <button
                        onClick={() => { navigate('/profile'); setShowUserDropdown(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <UserCircle className="w-4 h-4 text-slate-400" />
                        My Profile
                      </button>
                      {isCentralAdmin() && (
                        <>
                          {[
                            { label: 'Manage Branches', path: '/branches', icon: Building2 },
                            { label: 'Pending Approvals', path: '/pending-approvals', icon: CheckCircle },
                            { label: 'Budget', path: isBranchCentralAdmin ? '/branch-central-budget' : '/budget-overview', icon: Wallet },
                            ...(isBYVEnabled() ? [
                              { label: 'My Vendors', path: '/my-vendors', icon: Store },
                              { label: 'Vendor Approvals', path: '/vendor-approval-queue', icon: ClipboardList },
                              { label: 'Rate Card Approvals', path: '/rate-card-approvals', icon: IndianRupee },
                            ] : []),
                          ].map(item => (
                            <button
                              key={item.path}
                              onClick={() => { navigate(item.path); setShowUserDropdown(false); }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                            >
                              <item.icon className="w-4 h-4 text-slate-400" />
                              {item.label}
                            </button>
                          ))}
                          <div className="my-1 border-t border-slate-100" />
                        </>
                      )}
                      {isBranchAdmin() && (
                        <>
                          <button
                            onClick={() => { navigate('/branch-budget'); setShowUserDropdown(false); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                          >
                            <Wallet className="w-4 h-4 text-slate-400" />
                            My Budget
                          </button>
                          <div className="my-1 border-t border-slate-100" />
                        </>
                      )}
                      <button
                        onClick={() => { setShowHelpModal(true); setShowUserDropdown(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <HelpCircle className="w-4 h-4 text-slate-400" />
                        Help & Support
                      </button>
                      <a
                        href="/privacy-policy.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setShowUserDropdown(false)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors"
                      >
                        <Shield className="w-4 h-4 text-slate-400" />
                        Privacy Policy
                      </a>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <div>
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white/60 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row justify-between items-center px-6 py-3 gap-2">
            <span className="text-[11px] text-slate-400">
              © 2026 ProcurAI Technologies Pvt. Ltd.
            </span>
            <div className="flex items-center gap-4">
              <button onClick={() => setShowHelpModal(true)} className="text-[11px] text-slate-400 hover:text-primary transition-colors">
                Help & Support
              </button>
              <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer" className="text-[11px] text-slate-400 hover:text-primary transition-colors">
                Privacy Policy
              </a>
              <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-primary transition-colors">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                </svg>
              </a>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-300">Powered by</span>
                <img src={awsLogo} alt="AWS" className="h-4 w-auto object-contain opacity-50" />
              </div>
            </div>
          </div>
        </footer>
      </div>
      <HelpSupportModal open={showHelpModal} onClose={() => setShowHelpModal(false)} />
      {/* TEMP DISABLED — model unavailable in prod */}
      {/* {location.pathname !== '/chat' && <ChatWidget />} */}
    </div>
  );
}
