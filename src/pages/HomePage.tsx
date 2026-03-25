import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, Wallet, BarChart3, ChevronRight, TrendingUp,
  Users, ArrowUpRight, Zap, Target, Award, MapPin, Mail, Phone,
  Globe, Building2, CheckCircle2, Shield, Layers, Bell, FileText,
  Activity, ArrowRight, Sparkles, Clock
} from 'lucide-react';
import tradenxtLogo from '@/assets/tradenxt-logo.svg';
import Header from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';
import { branchService } from '@/services/branchService';

const PLATFORM_STATS = [
  { label: 'Annual Savings / Enterprise', value: '₹25L+', icon: TrendingUp, color: 'from-emerald-500 to-teal-600' },
  { label: 'Order Accuracy', value: '99.8%', icon: CheckCircle2, color: 'from-blue-500 to-cyan-600' },
  { label: 'Procurement Cycle Reduction', value: '60%', icon: Zap, color: 'from-violet-500 to-purple-600' },
  { label: 'Enterprise Clients', value: '50+', icon: Building2, color: 'from-orange-500 to-amber-600' },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Multi-Branch Procurement',
    desc: 'Centralize purchasing across all branches with unified visibility and control.',
    gradient: 'from-sky-500 to-blue-600',
    glow: 'hsla(199,89%,50%,0.15)',
    path: '/products',
    live: true,
  },
  {
    icon: Shield,
    title: 'Budget Governance',
    desc: 'Set, track, and enforce budgets at branch level with real-time alerts.',
    gradient: 'from-violet-500 to-purple-600',
    glow: 'hsla(267,55%,60%,0.15)',
    path: '/budget-overview',
    live: true,
  },
  {
    icon: Bell,
    title: 'Approval Workflows',
    desc: 'Configurable multi-level approval chains to ensure compliance.',
    gradient: 'from-amber-500 to-orange-600',
    glow: 'hsla(38,92%,50%,0.15)',
    path: '/pending-approvals',
    live: true,
  },
  {
    icon: FileText,
    title: 'Automated Invoicing',
    desc: 'GST-compliant invoices generated automatically on order fulfilment.',
    gradient: 'from-emerald-500 to-teal-600',
    glow: 'hsla(152,60%,45%,0.15)',
    path: '/invoices',
    live: true,
  },
  {
    icon: BarChart3,
    title: 'Analytics & Reports',
    desc: 'Deep spend analytics with exportable reports for finance teams.',
    gradient: 'from-rose-500 to-pink-600',
    glow: 'hsla(0,84%,60%,0.15)',
    path: '/analytics',
    live: false,
  },
  {
    icon: Activity,
    title: 'Real-Time Tracking',
    desc: 'Live order status updates from placement to delivery proof.',
    gradient: 'from-cyan-500 to-blue-500',
    glow: 'hsla(199,89%,50%,0.12)',
    path: '/orders',
    live: true,
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isBranchAdmin, isCentralAdmin } = useAuthStore();
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [branchInfo, setBranchInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersRes = await orderService.getOrders();
        setRecentOrders((ordersRes.orders || []).slice(0, 5));

        if (isBranchAdmin() && user?.branchId) {
          try {
            const budgetRes = await budgetService.getBranchBudget();
            setBudgetData(budgetRes.budget);
          } catch { /* silent */ }
          try {
            const branchRes = await branchService.getBranchById(user.branchId);
            setBranchInfo(branchRes.branch || branchRes);
          } catch { /* silent */ }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isBranchAdmin, user?.branchId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-5" />
            <p className="text-slate-700 font-semibold text-lg">Loading your workspace…</p>
            <p className="text-slate-500 text-sm mt-1">Preparing your enterprise dashboard</p>
          </div>
        </div>
      </div>
    );
  }

  const budgetUsedPercent = budgetData
    ? Math.min(100, ((budgetData.allocated - budgetData.available) / budgetData.allocated) * 100)
    : 0;

  const quickActions = [
    {
      label: 'Browse Catalog',
      sub: 'Explore & order products',
      path: '/products',
      icon: ShoppingCart,
      gradient: 'from-sky-500 to-blue-600',
      tint: 'from-sky-50/60 to-transparent',
      badge: 'text-sky-700 bg-sky-50 border-sky-200',
      tag: 'Catalog',
      metric: 'Products available',
      metricColor: 'text-sky-600',
      action: 'Shop now',
      actionColor: 'text-sky-600',
    },
    {
      label: 'Budget Overview',
      sub: 'Track & manage spend',
      path: isBranchAdmin() ? '/branch-budget' : '/budget-overview',
      icon: Wallet,
      gradient: 'from-emerald-500 to-teal-600',
      tint: 'from-emerald-50/60 to-transparent',
      badge: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      tag: 'Finance',
      metric: budgetData ? `₹${budgetData.available?.toLocaleString('en-IN')} available` : 'View allocation',
      metricColor: 'text-emerald-600',
      action: 'View budget',
      actionColor: 'text-emerald-600',
    },
    {
      label: 'Analytics',
      sub: 'Reports & spend insights',
      path: '/analytics',
      icon: BarChart3,
      gradient: 'from-violet-500 to-purple-600',
      tint: 'from-violet-50/60 to-transparent',
      badge: 'text-violet-700 bg-violet-50 border-violet-200',
      tag: 'Insights',
      metric: `${recentOrders.length} orders this period`,
      metricColor: 'text-violet-600',
      action: 'View reports',
      actionColor: 'text-violet-600',
    },
    ...(isCentralAdmin() ? [{
      label: 'Manage Users',
      sub: 'Team access & roles',
      path: '/manage-users',
      icon: Users,
      gradient: 'from-rose-500 to-pink-600',
      tint: 'from-rose-50/60 to-transparent',
      badge: 'text-rose-700 bg-rose-50 border-rose-200',
      tag: 'Admin',
      metric: 'User management',
      metricColor: 'text-rose-600',
      action: 'Manage',
      actionColor: 'text-rose-600',
    }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />

      {/* ── HERO BANNER ─────────────────────────────────────────────── */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(230,50%,6%) 60%, hsl(267,55%,18%) 100%)' }}>
        {/* decorative blobs */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full opacity-10" style={{ background: 'radial-gradient(circle, hsl(199,89%,50%) 0%, transparent 70%)', transform: 'translate(30%, -40%)' }} />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full opacity-10" style={{ background: 'radial-gradient(circle, hsl(267,55%,60%) 0%, transparent 70%)', transform: 'translate(-30%, 40%)' }} />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div>
              {/* context chips */}
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <div className="inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-white/60 text-[11px] px-2.5 py-1 rounded-full">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  Enterprise Procurement · ProcurAI Technologies
                </div>
                <div className="flex items-center gap-1 bg-white/8 border border-white/10 text-white/50 text-[11px] px-2.5 py-1 rounded-full">
                  <Clock className="w-3 h-3" />
                  {new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
                </div>
                {isBranchAdmin() && (
                  <div className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/20 text-amber-300 text-[11px] px-2.5 py-1 rounded-full">
                    <Target className="w-3 h-3" />
                    Branch Admin{branchInfo ? ` · ${branchInfo.branchName || branchInfo.companyName}` : ''}
                  </div>
                )}
                {isCentralAdmin() && (
                  <div className="flex items-center gap-1 bg-amber-400/10 border border-amber-400/20 text-amber-300 text-[11px] px-2.5 py-1 rounded-full">
                    <Award className="w-3 h-3" />
                    Central Administrator
                  </div>
                )}
              </div>

              <h1 className="text-2xl lg:text-3xl font-bold text-white leading-snug mb-1">
                Welcome back, <span className="text-gradient-brand">{user?.firstName}</span>
              </h1>
              <p className="text-slate-400 text-sm mb-4 max-w-xl">
                Centralized procurement — orders, budgets &amp; teams across every branch in one place.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => navigate('/products')}
                  className="flex items-center gap-1.5 gradient-brand text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-brand hover:opacity-90 transition-all"
                >
                  <Zap className="w-3.5 h-3.5" /> Start Ordering
                </button>
                <button
                  onClick={() => navigate('/orders')}
                  className="flex items-center gap-1.5 bg-white/10 border border-white/20 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-white/15 transition-all"
                >
                  <Package className="w-3.5 h-3.5" /> View Orders
                </button>
              </div>
            </div>

            {/* right — compact system status */}
            <div className="hidden lg:block flex-shrink-0 w-52">
              <div className="bg-white/6 border border-white/10 rounded-xl p-4">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2.5 font-semibold">System Status</p>
                <div className="space-y-2">
                  {['Procurement Engine', 'Budget Sync', 'Approval Queue', 'Invoice Generator'].map((label) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">{label}</span>
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── PLATFORM STATS TICKER ─────────────────────────────────── */}
        <div className="relative z-10 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {PLATFORM_STATS.map((s, i) => (
                <div
                  key={s.label}
                  className={[
                    'flex items-center gap-3 px-4 py-3.5',
                    // on mobile (2-col): only col 0 gets right border, col 1 does not
                    i % 2 === 0 ? 'border-r border-white/10' : '',
                    // on desktop (4-col): last item has no right border
                    i === 3 ? 'lg:border-r-0' : 'lg:border-r lg:border-white/10',
                    // top border for bottom row on mobile
                    i >= 2 ? 'border-t border-white/10 lg:border-t-0' : '',
                  ].join(' ')}
                >
                  <div className={`w-7 h-7 rounded-md bg-gradient-to-br ${s.color} flex items-center justify-center flex-shrink-0`}>
                    <s.icon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-base font-bold text-white leading-none">{s.value}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-tight truncate">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">

        {/* ── QUICK ACTIONS ─────────────────────────────────────────── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full gradient-brand" />
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-widest">Quick Actions</h2>
            </div>
            <span className="text-xs text-slate-400">{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {quickActions.map((a) => (
              <button
                key={a.path}
                onClick={() => navigate(a.path)}
                className="group relative overflow-hidden text-left rounded-2xl border border-slate-200 bg-white shadow-card hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className={`h-1 w-full bg-gradient-to-r ${a.gradient}`} />
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-gradient-to-br ${a.tint}`} />
                <div className="relative p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${a.gradient} flex items-center justify-center shadow-md`}>
                      <a.icon className="w-5 h-5 text-white" />
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${a.badge}`}>{a.tag}</span>
                  </div>
                  <p className="font-bold text-slate-900 text-base mb-0.5">{a.label}</p>
                  <p className="text-xs text-slate-500 mb-4">{a.sub}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold ${a.metricColor}`}>{a.metric}</span>
                    <div className={`flex items-center gap-1 text-xs font-semibold ${a.actionColor} group-hover:gap-2 transition-all`}>
                      {a.action} <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* ── MAIN CONTENT GRID ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Recent Orders */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center">
                  <Package className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 text-sm">Recent Requisitions</h2>
                  <p className="text-xs text-slate-400">Latest procurement activity</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/orders')}
                className="flex items-center gap-1 text-xs text-primary font-semibold bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                View All <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {recentOrders.length === 0 ? (
              /* ── RICH EMPTY STATE ── */
              <div className="relative overflow-hidden">
                {/* gradient bg */}
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(135deg, hsl(199,89%,97%) 0%, hsl(267,55%,97%) 100%)' }} />
                <div className="relative px-6 py-10 flex flex-col items-center text-center">
                  {/* icon cluster */}
                  <div className="relative mb-6">
                    <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto">
                      <Package className="w-8 h-8 text-white" />
                    </div>
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-amber-400 rounded-lg flex items-center justify-center shadow-md">
                      <Zap className="w-3 h-3 text-white" />
                    </div>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base mb-1">No requisitions yet</h3>
                  <p className="text-slate-500 text-sm mb-6 max-w-xs">
                    Start by browsing the product catalog and placing your first procurement order.
                  </p>
                  {/* CTAs */}
                  <div className="flex flex-wrap gap-3 justify-center">
                    <button
                      onClick={() => navigate('/products')}
                      className="flex items-center gap-2 gradient-brand text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all"
                    >
                      <ShoppingCart className="w-4 h-4" /> Browse Catalog
                    </button>
                    <button
                      onClick={() => navigate('/orders')}
                      className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-all shadow-sm"
                    >
                      <FileText className="w-4 h-4" /> View All Orders
                    </button>
                  </div>
                  {/* hint tiles */}
                  <div className="grid grid-cols-3 gap-3 mt-8 w-full max-w-sm">
                    {[
                      { icon: ShoppingCart, label: 'Browse & add to cart', color: 'bg-sky-50 text-sky-600' },
                      { icon: FileText, label: 'Submit requisition', color: 'bg-violet-50 text-violet-600' },
                      { icon: CheckCircle2, label: 'Get approved & delivered', color: 'bg-emerald-50 text-emerald-600' },
                    ].map((step, i) => (
                      <div key={i} className="flex flex-col items-center gap-2 p-3 bg-white rounded-xl border border-slate-100 shadow-sm">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${step.color}`}>
                          <step.icon className="w-4 h-4" />
                        </div>
                        <p className="text-[11px] text-slate-500 text-center leading-tight">{step.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* ── FILLED STATE ── */
              <div className="divide-y divide-slate-50">
                {recentOrders.map((order) => {
                  const statusConfig: Record<string, { bar: string; badge: string; label: string; dot: string }> = {
                    delivered:        { bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Delivered',   dot: 'bg-emerald-500' },
                    shipped:          { bar: 'bg-blue-500',   badge: 'bg-blue-50 text-blue-700 border-blue-200',       label: 'Shipped',     dot: 'bg-blue-500' },
                    processing:       { bar: 'bg-blue-400',   badge: 'bg-blue-50 text-blue-700 border-blue-200',       label: 'Processing',  dot: 'bg-blue-400' },
                    approved:         { bar: 'bg-sky-500',    badge: 'bg-sky-50 text-sky-700 border-sky-200',          label: 'Approved',    dot: 'bg-sky-500' },
                    pending_approval: { bar: 'bg-amber-400',  badge: 'bg-amber-50 text-amber-700 border-amber-200',    label: 'Pending',     dot: 'bg-amber-400' },
                    pending:          { bar: 'bg-amber-400',  badge: 'bg-amber-50 text-amber-700 border-amber-200',    label: 'Pending',     dot: 'bg-amber-400' },
                    rejected:         { bar: 'bg-red-400',    badge: 'bg-red-50 text-red-700 border-red-200',          label: 'Rejected',    dot: 'bg-red-400' },
                    cancelled:        { bar: 'bg-slate-400',  badge: 'bg-slate-100 text-slate-600 border-slate-200',   label: 'Cancelled',   dot: 'bg-slate-400' },
                  };
                  const cfg = statusConfig[order.status] ?? statusConfig['pending'];
                  return (
                    <div
                      key={order._id}
                      onClick={() => navigate(`/orders/${order._id}`)}
                      className="group flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      {/* status bar */}
                      <div className={`w-1 h-10 rounded-full flex-shrink-0 ${cfg.bar}`} />
                      {/* icon */}
                      <div className="w-9 h-9 bg-slate-100 group-hover:bg-slate-200 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors">
                        <Package className="w-4 h-4 text-slate-500" />
                      </div>
                      {/* info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900 truncate">{order.orderNumber}</p>
                          <span className={`flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                            {cfg.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {order.items?.length || 0} items
                          {order.createdAt && ` · ${new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`}
                        </p>
                      </div>
                      {/* amount */}
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-slate-900">
                          ₹{(order.totals?.grandTotal || order.totalAmount || 0).toLocaleString('en-IN')}
                        </p>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-colors ml-auto mt-0.5" />
                      </div>
                    </div>
                  );
                })}
                {/* footer CTA */}
                <div className="px-5 py-3 bg-slate-50">
                  <button
                    onClick={() => navigate('/orders')}
                    className="w-full text-xs font-semibold text-primary hover:text-primary-700 flex items-center justify-center gap-1 py-1 transition-colors"
                  >
                    View all requisitions <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            {/* Budget Card — branch admin sees live data, central admin sees nav shortcuts */}
            {isBranchAdmin() && budgetData ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
                  <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Budget Overview</h3>
                    <p className="text-xs text-slate-500">Current period</p>
                  </div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 rounded-xl p-3">
                      <p className="text-xs text-slate-500 mb-1">Allocated</p>
                      <p className="font-bold text-slate-900 text-sm">₹{budgetData.allocated?.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-3">
                      <p className="text-xs text-slate-500 mb-1">Available</p>
                      <p className="font-bold text-emerald-700 text-sm">₹{budgetData.available?.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium">Utilization</span>
                      <span className="font-bold text-slate-900">{budgetUsedPercent.toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-700 ${
                          budgetUsedPercent >= 90 ? 'bg-gradient-to-r from-red-500 to-red-600'
                          : budgetUsedPercent >= 75 ? 'bg-gradient-to-r from-orange-500 to-orange-600'
                          : 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        }`}
                        style={{ width: `${budgetUsedPercent}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/branch-budget')}
                    className="w-full gradient-brand text-white py-2 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            ) : isCentralAdmin() ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card">
                <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
                  <div className="w-9 h-9 gradient-brand rounded-lg flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Admin Centre</h3>
                    <p className="text-xs text-slate-500">Central admin shortcuts</p>
                  </div>
                </div>
                <div className="p-3 space-y-1">
                  {[
                    { label: 'Budget Overview', path: '/budget-overview', icon: Wallet, color: 'text-emerald-600 bg-emerald-50' },
                    { label: 'Pending Approvals', path: '/pending-approvals', icon: CheckCircle2, color: 'text-amber-600 bg-amber-50' },
                    { label: 'Manage Branches', path: '/branches', icon: Building2, color: 'text-blue-600 bg-blue-50' },
                    { label: 'Manage Users', path: '/manage-users', icon: Users, color: 'text-violet-600 bg-violet-50' },
                  ].map((item) => (
                    <button
                      key={item.path}
                      onClick={() => navigate(item.path)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${item.color}`}>
                        <item.icon className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">{item.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 ml-auto group-hover:text-slate-500 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Performance Snapshot */}
            <div className="rounded-2xl p-5 text-white" style={{ background: 'linear-gradient(135deg, hsl(220,45%,12%) 0%, hsl(267,55%,22%) 100%)' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-white/15 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Performance</h3>
                  <p className="text-slate-400 text-xs">This month's activity</p>
                </div>
              </div>
              <div className="space-y-3">
                {/* Orders metric */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-300">Orders Placed</span>
                    <span className="font-bold text-white">{recentOrders.length}</span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-1.5">
                    <div
                      className="h-1.5 rounded-full bg-gradient-to-r from-sky-400 to-blue-500 transition-all duration-700"
                      style={{ width: `${Math.min(100, (recentOrders.length / 10) * 100)}%` }}
                    />
                  </div>
                </div>
                {/* Success rate metric */}
                {(() => {
                  const delivered = recentOrders.filter(o => o.status === 'delivered').length;
                  const successRate = recentOrders.length > 0 ? Math.round((delivered / recentOrders.length) * 100) : 0;
                  return (
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Delivery Rate</span>
                        <span className="font-bold text-white">{successRate}%</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-700"
                          style={{ width: `${successRate}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
                {/* Approved rate */}
                {(() => {
                  const approved = recentOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length;
                  const approvalRate = recentOrders.length > 0 ? Math.round((approved / recentOrders.length) * 100) : 0;
                  return (
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">Approval Rate</span>
                        <span className="font-bold text-white">{approvalRate}%</span>
                      </div>
                      <div className="w-full bg-white/10 rounded-full h-1.5">
                        <div
                          className="h-1.5 rounded-full bg-gradient-to-r from-violet-400 to-purple-500 transition-all duration-700"
                          style={{ width: `${approvalRate}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>

        {/* ── PLATFORM CAPABILITIES ─────────────────────────────────── */}
        <section className="relative overflow-hidden rounded-3xl" style={{ background: 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(230,50%,7%) 50%, hsl(267,55%,16%) 100%)' }}>
          {/* bg blobs */}
          <div className="absolute top-0 left-1/2 w-[500px] h-[500px] rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, hsl(199,89%,50%) 0%, transparent 70%)', transform: 'translate(-50%, -60%)' }} />
          <div className="absolute bottom-0 right-0 w-[300px] h-[300px] rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, hsl(267,55%,60%) 0%, transparent 70%)', transform: 'translate(40%, 40%)' }} />

          <div className="relative z-10 p-8 lg:p-12">
            {/* header */}
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 mb-10">
              <div>
                <div className="inline-flex items-center gap-2 bg-white/10 border border-white/20 text-white/80 text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Platform Capabilities
                </div>
                <h2 className="text-3xl font-bold text-white">Everything your enterprise needs</h2>
                <p className="text-slate-400 mt-2">Built for Indian enterprises managing multi-branch procurement at scale.</p>
              </div>
              <button
                onClick={() => navigate('/products')}
                className="flex-shrink-0 flex items-center gap-2 gradient-brand text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all hover:-translate-y-0.5"
              >
                Start Exploring <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* feature cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {FEATURES.map((f, i) => (
                <button
                  key={f.title}
                  onClick={() => navigate(f.path)}
                  className="group text-left relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/25 p-6 transition-all duration-300 hover:-translate-y-1 animate-fade-in"
                  style={{ animationDelay: `${i * 80}ms`, animation: `fadeInUp 0.4s ease forwards ${i * 80}ms` }}
                >
                  {/* glow on hover */}
                  <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none`} style={{ background: `radial-gradient(circle at 30% 30%, ${f.glow}, transparent 70%)` }} />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.gradient} flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                        <f.icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex items-center gap-2">
                        {f.live && (
                          <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-400/10 border border-emerald-400/20 px-2 py-0.5 rounded-full">
                            <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" /> LIVE
                          </span>
                        )}
                        <ArrowUpRight className="w-4 h-4 text-white/30 group-hover:text-white/70 transition-colors" />
                      </div>
                    </div>
                    <h3 className="font-bold text-white mb-2">{f.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed group-hover:text-slate-300 transition-colors">{f.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

      </main>

      {/* ── FOOTER ────────────────────────────────────────────────────── */}
      <footer className="bg-slate-900 text-white mt-12">
        {/* main footer grid */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* brand col */}
            <div className="lg:col-span-2">
              <img src={tradenxtLogo} alt="TradeNXT" className="h-8 w-auto object-contain mb-3" />
              <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                Multi-Tenant B2B SaaS Platform streamlining centralized procurement for Indian enterprises — delivering up to ₹25L in annual savings.
              </p>
              <p className="text-primary-400 text-xs font-semibold mt-3 uppercase tracking-widest">A ProcurAI Technologies Initiative</p>
              {/* nav links */}
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-5">
                {[
                  { label: 'Dashboard', path: '/home' },
                  { label: 'Products', path: '/products' },
                  { label: 'Orders', path: '/orders' },
                  { label: 'Invoices', path: '/invoices' },
                  { label: 'Analytics', path: '/analytics' },
                ].map((l) => (
                  <button
                    key={l.path}
                    onClick={() => navigate(l.path)}
                    className="text-xs text-slate-500 hover:text-white transition-colors"
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* contact col */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Contact</h3>
              <div className="space-y-2.5 text-sm text-slate-400">
                <p className="text-white font-medium text-sm">ProcurAI Technologies Pvt. Ltd.</p>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-primary-400 mt-0.5 flex-shrink-0" />
                  <span className="text-xs leading-relaxed">Easy Works Space, #349-354, JMD Megapolis, Sohna Road, Sector 48, Gurgaon 122018</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />
                  <span className="text-xs">+91-8884020208</span>
                </div>
              </div>
            </div>

            {/* email col */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">Get in Touch</h3>
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />
                  <a href="mailto:hello@procurai.tech" className="text-xs text-slate-400 hover:text-white transition-colors">hello@procurai.tech</a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-primary-400 flex-shrink-0" />
                  <a href="mailto:tradenxt@procur.tech" className="text-xs text-slate-400 hover:text-white transition-colors">tradenxt@procur.tech</a>
                </div>
                <div className="mt-4 p-3 bg-white/5 border border-white/10 rounded-xl">
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-semibold">Platform</p>
                  <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    All systems operational
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* copyright bar */}
        <div className="border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="text-xs text-slate-600">© 2025 ProcurAI Technologies Pvt. Ltd. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <button className="text-xs text-slate-600 hover:text-slate-300 transition-colors">Terms & Conditions</button>
              <span className="text-slate-700">·</span>
              <button className="text-xs text-slate-600 hover:text-slate-300 transition-colors">Privacy Policy</button>
              <span className="text-slate-700">·</span>
              <button className="text-xs text-slate-600 hover:text-slate-300 transition-colors">Disclaimer</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
