import {
  ShoppingCart, LogOut, Package, Building2, CheckCircle, Wallet,
  FileText, Bell, Search, Menu, ChevronDown, BarChart3, Users, X,
  Home, ShoppingBag, ClipboardList, TrendingUp, IndianRupee, Store
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useState, useRef, useEffect, useCallback } from 'react';
import tradenxtLogo from '@/assets/tradenxt-logo.svg';
import api from '@/services/api';
import { orderService } from '@/services/orderService';

const NAV_ITEMS = [
  { label: 'Dashboard',  path: '/home',      icon: Home },
  { label: 'Products',   path: '/products',  icon: ShoppingBag },
  { label: 'Orders',     path: '/orders',    icon: ClipboardList },
  { label: 'Invoices',   path: '/invoices',  icon: FileText },
  // { label: 'Rate Cards', path: '/my-rate-cards', icon: IndianRupee }, // temporarily disabled
  { label: 'Analytics',  path: '/analytics', icon: TrendingUp },
];

export default function Header() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { getTotalItems }                          = useCartStore();
  const { user, logout, isCentralAdmin, isBranchAdmin, isBYVEnabled, refreshBYVStatus } = useAuthStore();
  // Stable ref so the route-change effect doesn't re-fire on every render
  const refreshBYVStatusRef = useRef(refreshBYVStatus);
  refreshBYVStatusRef.current = refreshBYVStatus;

  const [showDropdown,      setShowDropdown]      = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu,    setShowMobileMenu]    = useState(false);
  const [searchFocused,     setSearchFocused]     = useState(false);
  const [searchQuery,       setSearchQuery]       = useState('');
  const [searchResults,     setSearchResults]     = useState<{ products: any[]; orders: any[] }>({ products: [], orders: [] });
  const [searchLoading,     setSearchLoading]     = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [notifications,     setNotifications]     = useState<any[]>([]);

  const dropdownRef      = useRef<HTMLDivElement>(null);
  const notificationRef  = useRef<HTMLDivElement>(null);
  const searchRef        = useRef<HTMLDivElement>(null);
  const searchTimer      = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refresh BYV status on every location change so nav items stay in sync with DB
  useEffect(() => { refreshBYVStatusRef.current() }, [location.pathname]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Fetch real notifications on mount and every 30s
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

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch { /* silent */ }
  };

  const markOneRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch { /* silent */ }
  };

  const getNotifIcon = (type: string) => {
    if (type === 'challan_generated') return '📄';
    if (type === 'quote_submitted' || type === 'quote_resubmitted') return '💰';
    if (type === 'quote_approved') return '✅';
    if (type === 'quote_rejected') return '❌';
    return '🔔';
  };

  const getNotifLink = (notif: any) => {
    if (notif.itemId) return `/orders/${notif.itemId}`;
    return null;
  };

  const handleNotifClick = (notif: any) => {
    markOneRead(notif._id);
    const link = getNotifLink(notif);
    if (link) { navigate(link); setShowNotifications(false); }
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

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current     && !dropdownRef.current.contains(e.target as Node))     setShowDropdown(false);
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) setShowNotifications(false);
      if (searchRef.current       && !searchRef.current.contains(e.target as Node))       { setShowSearchResults(false); setSearchFocused(false); }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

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

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults({ products: [], orders: [] });
    setShowSearchResults(false);
  };

  const LOGIN_URL = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175';
  const handleLogout = () => { logout(); window.location.href = LOGIN_URL; };
  const isActive = (path: string) => location.pathname === path;

  const adminNavItems = isCentralAdmin() ? [
    { label: 'Branches',  path: '/branches',          icon: Building2  },
    { label: 'Users',     path: '/manage-users',       icon: Users      },
    { label: 'Approvals', path: '/pending-approvals',  icon: CheckCircle },
    { label: 'Budget',    path: '/budget-overview',    icon: Wallet     },
    ...(isBYVEnabled() ? [
      { label: 'My Vendors',       path: '/my-vendors',             icon: Store       },
      { label: 'Onboarding Requests', path: '/vendor-onboarding-requests', icon: Users },
      { label: 'Vendor Approvals', path: '/vendor-approval-queue',  icon: ClipboardList },
      { label: 'Rate Card Approvals', path: '/rate-card-approvals', icon: IndianRupee },
    ] : []),
  ] : isBranchAdmin() ? [
    { label: 'My Budget', path: '/branch-budget', icon: Wallet },
  ] : [];

  /* ─────────────────────────────────────────── */
  return (
    <div className="sticky top-0 z-50">

      {/* ══════════════════════════════════════
          TOP BAR  —  logo · search · actions
      ══════════════════════════════════════ */}
      <header
        className="border-b border-white/10"
        style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%) 0%,hsl(230,50%,8%) 60%,hsl(267,55%,16%) 100%)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">

            {/* Logo */}
            <div
              className="flex items-center gap-3 cursor-pointer flex-shrink-0"
              onClick={() => navigate('/home')}
            >
              <img src={tradenxtLogo} alt="TradeNXT ™" className="h-8 w-auto object-contain" />
              <div className="hidden sm:block h-5 w-px bg-white/20" />
              <span className="hidden sm:block text-[11px] font-semibold text-white/40 uppercase tracking-widest">
                Enterprise
              </span>
            </div>

            {/* Search */}
            <div ref={searchRef} className={`hidden md:flex relative items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-200 flex-shrink-0 ${
              searchFocused ? 'bg-white/12 border-white/25 w-56' : 'bg-white/6 border-white/10 w-40'
            }`}>
              <Search className="w-3.5 h-3.5 text-white/35 flex-shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => { setSearchFocused(true); if (searchQuery) setShowSearchResults(true); }}
                placeholder="Search products, orders…"
                className="bg-transparent text-xs text-white placeholder-white/30 outline-none w-full"
              />
              {searchQuery && (
                <button onClick={clearSearch} className="flex-shrink-0">
                  <X className="w-3 h-3 text-white/40 hover:text-white/70" />
                </button>
              )}

              {/* Results dropdown */}
              {showSearchResults && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50">
                  {searchLoading ? (
                    <div className="px-4 py-3 text-xs text-white/40 flex items-center gap-2">
                      <div className="w-3 h-3 border border-white/30 border-t-transparent rounded-full animate-spin" />
                      Searching…
                    </div>
                  ) : searchResults.products.length === 0 && searchResults.orders.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-white/40">No results for "{searchQuery}"</div>
                  ) : (
                    <>
                      {searchResults.products.length > 0 && (
                        <div>
                          <p className="px-4 pt-3 pb-1 text-[10px] font-semibold text-white/30 uppercase tracking-widest">Products</p>
                          {searchResults.products.map((p: any) => (
                            <button
                              key={p._id}
                              onClick={() => handleSearchSelect(`/product/${p._id}`)}
                              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/8 transition-colors text-left"
                            >
                              <div className="w-7 h-7 bg-white/8 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                                {p.images?.[0]?.url
                                  ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-0.5" />
                                  : <ShoppingBag className="w-3.5 h-3.5 text-white/40" />}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-white truncate">{p.name}</p>
                                {p.category?.level1MainCategory && (
                                  <p className="text-[10px] text-white/35 truncate">{p.category.level1MainCategory}</p>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.orders.length > 0 && (
                        <div className={searchResults.products.length > 0 ? 'border-t border-white/8' : ''}>
                          <p className="px-4 pt-3 pb-1 text-[10px] font-semibold text-white/30 uppercase tracking-widest">Orders</p>
                          {searchResults.orders.map((o: any) => (
                            <button
                              key={o._id}
                              onClick={() => handleSearchSelect(`/orders/${o._id}`)}
                              className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-white/8 transition-colors text-left"
                            >
                              <div className="w-7 h-7 bg-white/8 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Package className="w-3.5 h-3.5 text-white/40" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-white">{o.orderNumber}</p>
                                <p className="text-[10px] text-white/35">{o.items?.length || 0} items · {o.status}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="border-t border-white/8 px-4 py-2">
                        <button
                          onClick={() => handleSearchSelect(`/products`)}
                          className="text-[11px] text-sky-400 hover:text-sky-300 font-medium transition-colors"
                        >
                          Browse all products →
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Right actions */}
            <div className="flex items-center gap-1">

              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  onClick={() => { setShowNotifications(!showNotifications); setShowDropdown(false); }}
                  className="relative p-2 text-white/45 hover:text-white/90 hover:bg-white/8 rounded-lg transition-all"
                >
                  <Bell className="w-[17px] h-[17px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-3.5 h-3.5 bg-rose-500 text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                      <h3 className="text-sm font-semibold text-white">Notifications</h3>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <span className="text-[10px] font-bold text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded-full">{unreadCount} new</span>
                        )}
                        {unreadCount > 0 && (
                          <button onClick={markAllRead} className="text-[10px] text-white/40 hover:text-white/70 transition-colors">Mark all read</button>
                        )}
                      </div>
                    </div>
                    <div className="divide-y divide-white/5 max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-6 text-center text-xs text-white/30">No notifications</div>
                      ) : notifications.map(n => (
                        <div
                          key={n._id}
                          onClick={() => handleNotifClick(n)}
                          className={`flex gap-3 px-4 py-3 hover:bg-white/5 cursor-pointer transition-colors ${!n.isRead ? 'bg-white/3' : ''}`}
                        >
                          <div className="flex-shrink-0 mt-0.5">
                            <span className="text-sm">{getNotifIcon(n.type)}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs leading-relaxed ${!n.isRead ? 'text-white' : 'text-white/50'}`}>{n.message}</p>
                            <p className="text-[10px] text-white/30 mt-0.5">{timeAgo(n.createdAt)}</p>
                          </div>
                          {!n.isRead && <div className="w-1.5 h-1.5 rounded-full bg-rose-400 flex-shrink-0 mt-1.5" />}
                        </div>
                      ))}
                    </div>
                    <div className="px-4 py-2.5 border-t border-white/10">
                      <button onClick={() => navigate('/orders')} className="text-xs text-sky-400 hover:text-sky-300 font-medium transition-colors">
                        View all orders →
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Cart */}
              <button
                onClick={() => navigate('/cart')}
                className="relative p-2 text-white/45 hover:text-white/90 hover:bg-white/8 rounded-lg transition-all"
              >
                <ShoppingCart className="w-[17px] h-[17px]" />
                {getTotalItems() > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 gradient-brand text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                    {getTotalItems()}
                  </span>
                )}
              </button>

              {/* Divider */}
              <div className="w-px h-5 bg-white/15 mx-2" />

              {/* User avatar + dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => { setShowDropdown(!showDropdown); setShowNotifications(false); }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/8 transition-all"
                >
                  <div className="w-7 h-7 gradient-brand rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-white/85 leading-none">{user?.firstName}</p>
                    <p className="text-[10px] text-white/35 mt-0.5 leading-none">
                      {isCentralAdmin() ? 'Central Admin' : isBranchAdmin() ? 'Branch Admin' : 'User'}
                    </p>
                  </div>
                  <ChevronDown className="w-3 h-3 text-white/25 hidden sm:block flex-shrink-0" />
                </button>

                {showDropdown && (
                  <div className="absolute right-0 mt-2 w-60 bg-slate-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/10 bg-white/3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 gradient-brand rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{user?.firstName} {user?.lastName}</p>
                          <p className="text-[11px] text-white/40 truncate">{user?.email}</p>
                        </div>
                      </div>
                    </div>

                    <div className="p-1.5 space-y-0.5">
                      {isCentralAdmin() && (
                        <>
                          {[
                            { label: 'Manage Branches',   path: '/branches',          icon: Building2   },
                            { label: 'Pending Approvals', path: '/pending-approvals', icon: CheckCircle },
                            { label: 'Budget Overview',   path: '/budget-overview',   icon: Wallet      },
                            { label: 'Analytics',         path: '/analytics',         icon: BarChart3   },
                            ...(isBYVEnabled() ? [
                              { label: 'My Vendors',       path: '/my-vendors',            icon: Store        },
                              { label: 'Onboarding Requests', path: '/vendor-onboarding-requests', icon: Users },
                              { label: 'Vendor Approvals', path: '/vendor-approval-queue', icon: ClipboardList },
                              { label: 'Rate Card Approvals', path: '/rate-card-approvals', icon: IndianRupee },
                            ] : []),
                          ].map(item => (
                            <button key={item.path} onClick={() => { navigate(item.path); setShowDropdown(false); }}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-white/65 hover:text-white hover:bg-white/8 rounded-lg transition-colors">
                              <item.icon className="w-3.5 h-3.5 text-white/35" />{item.label}
                            </button>
                          ))}
                          <div className="my-1 border-t border-white/8" />
                        </>
                      )}
                      {isBranchAdmin() && (
                        <>
                          <button onClick={() => { navigate('/branch-budget'); setShowDropdown(false); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-white/65 hover:text-white hover:bg-white/8 rounded-lg transition-colors">
                            <Wallet className="w-3.5 h-3.5 text-white/35" /> My Budget
                          </button>
                          <div className="my-1 border-t border-white/8" />
                        </>
                      )}
                      {[
                        { label: 'My Orders', path: '/orders',   icon: Package  },
                        { label: 'Invoices',  path: '/invoices', icon: FileText },
                      ].map(item => (
                        <button key={item.path} onClick={() => { navigate(item.path); setShowDropdown(false); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-white/65 hover:text-white hover:bg-white/8 rounded-lg transition-colors">
                          <item.icon className="w-3.5 h-3.5 text-white/35" />{item.label}
                        </button>
                      ))}
                    </div>

                    <div className="p-1.5 border-t border-white/10">
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-400/8 rounded-lg transition-colors">
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile hamburger */}
              <button
                className="lg:hidden p-2 text-white/50 hover:text-white hover:bg-white/8 rounded-lg transition-all ml-1"
                onClick={() => setShowMobileMenu(!showMobileMenu)}
              >
                {showMobileMenu ? <X className="w-[18px] h-[18px]" /> : <Menu className="w-[18px] h-[18px]" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════
          SUB-NAV BAR  —  page navigation
      ══════════════════════════════════════ */}
      <nav
        className="hidden lg:block border-b border-white/8"
        style={{ background: 'linear-gradient(135deg,hsl(220,38%,14%) 0%,hsl(230,42%,12%) 60%,hsl(267,45%,20%) 100%)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 h-10">

            {/* Main nav links */}
            {NAV_ITEMS.map(item => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`relative flex items-center gap-2 px-3.5 h-full text-sm font-medium transition-all duration-150 ${
                  isActive(item.path)
                    ? 'text-white'
                    : 'text-white/45 hover:text-white/80'
                }`}
              >
                <item.icon className="w-3.5 h-3.5 flex-shrink-0" />
                {item.label}
                {/* active underline */}
                {isActive(item.path) && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full gradient-brand" />
                )}
              </button>
            ))}

            {/* Admin / Management dropdown */}
            {adminNavItems.length > 0 && (
              <div className="relative group ml-1">
                <button className="flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium text-white/45 hover:text-white/80 transition-all duration-150">
                  <Building2 className="w-3.5 h-3.5" />
                  Management
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
                <div className="absolute top-full left-0 mt-1 w-56 rounded-xl border border-slate-200 shadow-[0_8px_30px_rgba(0,0,0,0.18)] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 py-1.5 overflow-hidden z-50" style={{ background: 'hsl(222,47%,14%)' }}>
                  {adminNavItems.map(item => (
                    <button
                      key={item.path}
                      onClick={() => navigate(item.path)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-150 ${
                        isActive(item.path)
                          ? 'text-white bg-white/10'
                          : 'text-white/70 hover:text-white hover:bg-white/8'
                      }`}
                    >
                      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0" style={{ background: isActive(item.path) ? 'rgba(14,165,233,0.2)' : 'rgba(255,255,255,0.06)' }}>
                        <item.icon className="w-3.5 h-3.5" style={{ color: isActive(item.path) ? '#38bdf8' : 'rgba(255,255,255,0.5)' }} />
                      </div>
                      {item.label}
                      {isActive(item.path) && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sky-400 flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ══════════════════════════════════════
          MOBILE NAV  —  slide-down panel
      ══════════════════════════════════════ */}
      {showMobileMenu && (
        <div
          className="lg:hidden border-t border-white/10 backdrop-blur-sm"
          style={{ background: 'hsl(220,42%,12%)' }}
        >
          <div className="max-w-7xl mx-auto px-4 py-3 space-y-0.5">
            {NAV_ITEMS.map(item => (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); setShowMobileMenu(false); }}
                className={`w-full flex items-center gap-3 text-left px-3 py-2.5 text-sm rounded-lg transition-colors ${
                  isActive(item.path)
                    ? 'text-white bg-white/10 font-semibold'
                    : 'text-white/55 hover:text-white hover:bg-white/6'
                }`}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </button>
            ))}
            {adminNavItems.length > 0 && (
              <>
                <div className="my-2 border-t border-white/8" />
                <p className="px-3 py-1 text-[10px] font-semibold text-white/25 uppercase tracking-widest">Management</p>
                {adminNavItems.map(item => (
                  <button
                    key={item.path}
                    onClick={() => { navigate(item.path); setShowMobileMenu(false); }}
                    className="w-full flex items-center gap-3 text-left px-3 py-2.5 text-sm text-white/55 hover:text-white hover:bg-white/6 rounded-lg transition-colors"
                  >
                    <item.icon className="w-4 h-4 text-white/35 flex-shrink-0" />
                    {item.label}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
