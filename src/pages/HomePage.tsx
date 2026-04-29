import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, Wallet, BarChart3, ChevronRight, TrendingUp,
  Users, ArrowUpRight, Zap, Target, Award,
  Building2, CheckCircle2, Shield, Layers, Bell, FileText,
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
                  onClick={() => {
                    let path = f.path;
                    if (isBranchAdmin()) {
                      if (path === '/budget-overview') path = '/branch-budget';
                      else if (path === '/pending-approvals') path = '/orders';
                    }
                    navigate(path);
                  }}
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
      <footer style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%) 0%,hsl(230,50%,8%) 60%,hsl(267,55%,16%) 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 24px', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)' }}>
            Copyright 2025 © ProcurAI Technologies Pvt. Ltd.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <a href="/help-support" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', textDecoration: 'none' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
            >Help &amp; Support</a>
            <a href="/privacy-policy.pdf" target="_blank" rel="noopener noreferrer" style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', textDecoration: 'none' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
            >Privacy Policy</a>
            {/* LinkedIn icon */}
            <a href="https://www.linkedin.com/company/procur-ai-poweredbyaws/posts/?feedView=all" target="_blank" rel="noopener noreferrer"
              style={{ color: 'rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.7)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
              </svg>
            </a>
            {/* Powered by AWS */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)' }}>Powered by</span>
              <svg width="28" height="17" viewBox="0 0 60 36" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ opacity: 0.45 }}>
                <path d="M16.89 13.6c0 .64.07 1.16.2 1.54.14.38.32.8.57 1.24.09.14.13.29.13.43 0 .19-.12.38-.36.57l-1.2.8c-.17.11-.34.17-.5.17-.19 0-.38-.1-.57-.29a5.9 5.9 0 0 1-.68-1.01 16.3 16.3 0 0 1-.59-1.27c-1.48 1.75-3.34 2.62-5.58 2.62-1.6 0-2.87-.46-3.8-1.37-.93-.91-1.4-2.13-1.4-3.64 0-1.61.57-2.92 1.72-3.9 1.15-.99 2.68-1.48 4.62-1.48.64 0 1.3.05 2 .15.7.1 1.41.25 2.16.43V7.6c0-1.47-.31-2.5-.92-3.08-.62-.58-1.67-.87-3.16-.87-.68 0-1.38.08-2.1.25-.72.17-1.42.38-2.1.64-.31.14-.54.22-.68.25a1.2 1.2 0 0 1-.3.04c-.26 0-.39-.19-.39-.57V3.1c0-.3.04-.52.13-.65.09-.13.26-.26.51-.38A12.8 12.8 0 0 1 7.6.9 14.5 14.5 0 0 1 10.5.5c2.3 0 3.98.52 5.06 1.57 1.07 1.05 1.61 2.64 1.61 4.78v6.75h-.28zm-7.7 2.88c.62 0 1.26-.11 1.93-.34.67-.23 1.27-.65 1.77-1.23.3-.35.52-.74.64-1.18.12-.44.2-.97.2-1.6v-.77a15.8 15.8 0 0 0-1.73-.32 14.1 14.1 0 0 0-1.77-.11c-1.26 0-2.18.25-2.8.76-.62.5-.92 1.22-.92 2.16 0 .88.22 1.54.68 1.98.45.44 1.09.65 1.99.65zm15.1 2.04c-.34 0-.57-.06-.72-.19-.15-.12-.28-.38-.4-.74L19.6 5.5c-.12-.37-.18-.62-.18-.75 0-.3.15-.46.45-.46h1.84c.35 0 .59.06.73.19.15.12.27.38.38.74l3.1 12.23 2.88-12.23c.1-.37.22-.62.37-.74.15-.13.4-.19.74-.19h1.5c.35 0 .59.06.74.19.15.12.28.38.37.74l2.91 12.38 3.2-12.38c.11-.37.24-.62.38-.74.15-.13.38-.19.73-.19h1.74c.3 0 .46.15.46.46 0 .09-.01.18-.04.28-.03.1-.07.24-.14.43l-4.5 12.1c-.12.37-.25.62-.4.74-.15.12-.38.19-.71.19h-1.62c-.35 0-.59-.06-.74-.19-.15-.13-.28-.38-.37-.75L30.5 6.6l-2.86 11.57c-.1.37-.22.62-.37.75-.15.13-.4.19-.74.19h-1.62zm24.02.5c-.98 0-1.96-.11-2.91-.34-.95-.23-1.69-.48-2.2-.76-.3-.17-.51-.36-.58-.53a1.34 1.34 0 0 1-.11-.52v-1.2c0-.38.14-.57.42-.57.11 0 .22.02.33.06.11.04.27.11.44.19.6.27 1.25.48 1.94.62.7.14 1.38.21 2.08.21 1.1 0 1.96-.19 2.56-.58.6-.38.91-.93.91-1.63 0-.48-.15-.88-.46-1.2-.3-.33-.88-.62-1.72-.9l-2.47-.77c-1.25-.39-2.17-.97-2.74-1.73a4.1 4.1 0 0 1-.86-2.52c0-.73.16-1.37.47-1.93.31-.56.73-1.05 1.26-1.44.53-.4 1.13-.7 1.83-.9.7-.21 1.44-.31 2.22-.31.39 0 .79.02 1.18.07.4.05.76.12 1.12.2.34.09.66.19.96.3.3.11.54.22.71.33.24.14.41.28.51.43.1.15.15.34.15.57v1.11c0 .38-.14.58-.41.58-.15 0-.38-.07-.69-.22a8.3 8.3 0 0 0-3.47-.72c-1 0-1.79.16-2.35.49-.56.33-.85.83-.85 1.53 0 .48.17.89.5 1.22.34.33.96.65 1.86.94l2.42.77c1.23.39 2.12.94 2.66 1.65.54.71.8 1.52.8 2.42 0 .75-.15 1.42-.45 2.01-.3.59-.72 1.11-1.26 1.53-.54.43-1.18.75-1.93.97-.78.23-1.6.34-2.48.34z" fill="rgba(255,255,255,0.6)"/>
              </svg>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
