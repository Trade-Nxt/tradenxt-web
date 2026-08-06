import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, Wallet, BarChart3, ChevronRight, TrendingUp,
  Users, Target, Award, Building2, CheckCircle2, Clock,
  Truck, AlertCircle, Zap, FileText, IndianRupee, CreditCard,
  Search, SlidersHorizontal, Grid3X3
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  RadialBarChart, RadialBar, Legend
} from 'recharts';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';
import { branchService } from '@/services/branchService';
import api from '@/services/api';
import { invoiceService } from '@/services/invoiceService';
import MiniAnalytics from '@/components/MiniAnalytics';
import { useCartStore } from '@/stores/cartStore';

function useCountUp(target: number, duration = 900, trigger = true) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!trigger) return;
    if (target === 0) { setVal(0); return; }
    const steps = 30;
    const inc = target / steps;
    let cur = 0;
    const t = setInterval(() => {
      cur = Math.min(cur + inc, target);
      setVal(Math.round(cur));
      if (cur >= target) clearInterval(t);
    }, duration / steps);
    return () => clearInterval(t);
  }, [target, trigger]);
  return val;
}

// ── Power BI-style Order Status Donut ──────────────────────────────────────
const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  delivered:        { label: 'Delivered',        color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  approved:         { label: 'Approved',          color: '#3b82f6', bg: 'rgba(59,130,246,0.12)' },
  processing:       { label: 'Processing',        color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)' },
  shipped:          { label: 'Shipped',           color: '#06b6d4', bg: 'rgba(6,182,212,0.12)'  },
  pending:          { label: 'Pending',           color: '#f59e0b', bg: 'rgba(245,158,11,0.12)' },
  pending_approval: { label: 'Pending Approval',  color: '#f97316', bg: 'rgba(249,115,22,0.12)' },
  rejected:         { label: 'Rejected',          color: '#ef4444', bg: 'rgba(239,68,68,0.12)'  },
  cancelled:        { label: 'Cancelled',         color: '#94a3b8', bg: 'rgba(148,163,184,0.12)'},
};

function OrderStatusDonut({ orders, triggered, navigate, isBranchAdmin, budgetSummary }: { orders: any[]; triggered: boolean; navigate: any; isBranchAdmin: boolean; budgetSummary: any }) {
  const total       = orders.length;
  const delivered   = orders.filter(o => o.status === 'delivered').length;
  const pending     = orders.filter(o => ['pending','pending_approval'].includes(o.status)).length;
  const inProg      = orders.filter(o => ['approved','processing','shipped'].includes(o.status)).length;
  const rejected    = orders.filter(o => ['rejected','cancelled'].includes(o.status)).length;
  const delivRate   = total > 0 ? Math.round((delivered / total) * 100) : 0;
  const approvedCnt = orders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length;
  const approvalRate = total > 0 ? Math.round((approvedCnt / total) * 100) : 0;

  const slices = Object.entries(
    orders.reduce((acc: Record<string, number>, o) => { acc[o.status] = (acc[o.status] || 0) + 1; return acc; }, {})
  ).map(([status, count]) => ({ name: STATUS_META[status]?.label || status, value: count as number, color: STATUS_META[status]?.color || '#94a3b8' }));

  return (
    <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white" style={{ boxShadow: '0 4px 24px -4px rgba(0,0,0,0.08)' }}>
      <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#06b6d4,#8b5cf6,#10b981,#f59e0b)' }} />

      <div className="flex items-center justify-between px-5 py-3.5" style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#06b6d4,#3b82f6)' }}>
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Order Analytics</h3>
            <p className="text-[10px] text-white/40">{total} orders · live data</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-[10px] text-white/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
          </span>
          <button onClick={() => navigate('/orders')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-white/70 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/30 transition-all ml-2">
            View All <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* ── BODY: pie left, everything right ── */}
      <div className="flex" style={{ minHeight: 340 }}>

        {/* PIE — narrow fixed column, full height */}
        <div className="relative flex-shrink-0 border-r border-slate-100 flex flex-col" style={{ width: 570 }}>
          {total === 0 ? (
            <div className="flex items-center justify-center flex-1 text-slate-300 text-xs">No orders</div>
          ) : (
            <>
              {/* pie + legend side by side */}
              <div className="relative flex" style={{ height: 340 }}>
                <div className="flex-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={slices} cx="50%" cy={170} innerRadius={88} outerRadius={136}
                        paddingAngle={slices.length > 1 ? 2 : 0} dataKey="value" stroke="none"
                        startAngle={90} endAngle={-270} animationBegin={0} animationDuration={900}>
                        {slices.map((s, i) => <Cell key={i} fill={s.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 11, color: '#fff' }}
                        formatter={(v: any, n: any) => [`${v} orders`, n]} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute pointer-events-none" style={{ top: 170, left: 0, right: 120, transform: 'translateY(-50%)', textAlign: 'center' }}>
                    <span className="text-5xl font-black text-slate-900" style={{ fontVariantNumeric: 'tabular-nums' }}>{total}</span>
                    <p className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">orders</p>
                  </div>
                </div>
                {/* legend: right of pie */}
                <div className="flex flex-col justify-center gap-3 pr-4" style={{ width: 120 }}>
                  {Object.values(STATUS_META).map((meta, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-4 h-4 rounded-sm flex-shrink-0" style={{ background: meta.color }} />
                      <span className="text-[13px] font-medium text-slate-600">{meta.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* RIGHT: 2 sections separated by dividers */}
        <div className="flex-1 flex min-w-0 divide-x divide-slate-100">

          {/* SECTION 2: Budget Overview — 3 stacked cards */}
          <div className="flex flex-col justify-between gap-0 px-4 py-4" style={{ width: 260 }}>
            <div className="flex items-center gap-1.5 mb-3">
              <Wallet className="w-3 h-3 text-slate-400" />
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Budget Overview</p>
            </div>
            {!budgetSummary?.summary ? (
              <p className="text-xs text-slate-300">No budget configured</p>
            ) : (
              <div className="flex flex-col gap-2.5 flex-1 justify-between">
                {[
                  { label: 'Allocated', value: budgetSummary.summary.totalAllocated, color: '#06b6d4', bg: '#ecfeff' },
                  { label: 'Used',      value: budgetSummary.summary.totalUsed,      color: '#8b5cf6', bg: '#f5f3ff' },
                  { label: 'Available', value: budgetSummary.summary.totalAvailable, color: '#10b981', bg: '#f0fdf4' },
                ].map((k) => (
                  <div key={k.label} className="flex-1 flex flex-col justify-center rounded-xl px-3 py-2.5" style={{ background: k.bg, border: `1px solid ${k.color}30` }}>
                    <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: k.color }}>{k.label}</p>
                    <p className="text-base font-black text-slate-900 mt-0.5" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {`₹${Math.abs(k.value || 0).toLocaleString('en-IN')}`}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 3: Per-budget vertical bar chart */}
          <div className="flex-1 flex flex-col p-4 gap-2">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Budget Utilisation</p>
              <button onClick={() => navigate(isBranchAdmin ? '/branch-budget' : '/budget-overview')}
                className="text-[9px] font-bold text-slate-400 hover:text-slate-700 flex items-center gap-0.5 transition-colors">
                Details <ChevronRight className="w-2.5 h-2.5" />
              </button>
            </div>
            {!budgetSummary ? (
              <p className="text-xs text-slate-300">No data</p>
            ) : (() => {
              const allBudgets = [budgetSummary.hqBudget, ...(budgetSummary.branchBudgets || [])].filter(Boolean);
              const chartData = allBudgets.map((b: any) => ({
                name: b.branchId?.branchName || b.branchId?.branchCode || 'HQ',
                used: Math.round(b.usedAmount || 0),
                allocated: Math.round(b.allocatedAmount || 0),
                pct: b.allocatedAmount > 0 ? Math.min(100, Math.round((b.usedAmount / b.allocatedAmount) * 100)) : 0,
              }));
              const maxVal = Math.max(...chartData.map((d: any) => d.allocated), 1);
              return (
                <div className="flex-1 flex items-end gap-3 pt-2">
                  {chartData.map((d: any, i: number) => {
                    const barColor = d.pct > 90 ? '#ef4444' : d.pct > 75 ? '#f59e0b' : '#10b981';
                    const usedH = Math.round((d.used / maxVal) * 100);
                    const allocH = Math.round((d.allocated / maxVal) * 100);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        {/* pct label */}
                        <span className="text-[10px] font-black" style={{ color: barColor }}>{d.pct}%</span>
                        {/* bar container */}
                        <div className="w-full relative flex items-end rounded-t-lg overflow-hidden bg-slate-100" style={{ height: 120 }}>
                          {/* allocated (background) */}
                          <div className="absolute bottom-0 left-0 right-0 rounded-t-lg"
                            style={{ height: `${allocH}%`, background: '#e2e8f0' }} />
                          {/* used (foreground) */}
                          <div className="absolute bottom-0 left-0 right-0 rounded-t-lg transition-all duration-1000"
                            style={{ height: `${usedH}%`, background: barColor }} />
                        </div>
                        {/* name */}
                        <span className="text-[9px] font-semibold text-slate-500 text-center leading-tight">{d.name}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isBranchAdmin, isCentralAdmin } = useAuthStore();
  // isCentralAdmin may not exist on older store versions — guard it
  const centralAdminCheck = typeof isCentralAdmin === 'function' ? isCentralAdmin : () => user?.role === 'central_admin';
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [budgetSummary, setBudgetSummary] = useState<any>(null);
  const [branchInfo, setBranchInfo] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [paymentStats, setPaymentStats] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState<number[]>([]);
  const [now, setNow] = useState(new Date());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [toolbarVisible, setToolbarVisible] = useState(false);
  const toolbarSentinelRef = useRef<HTMLDivElement>(null);
  const browseAllRef = useRef<any[]>([]);
  const { addItem } = useCartStore();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersRes = await orderService.getOrders();
        const orders = ordersRes.orders || [];
        setAllOrders(orders);
        setRecentOrders(orders.slice(0, 5));

        try {
          const invRes = await invoiceService.getInvoices({});
          setInvoices(invRes.invoices || []);
        } catch { /* silent */ }

        try {
          const [pmtRes, walletRes] = await Promise.all([
            api.get('/payments/my-payments', { params: { limit: 4 } }),
            api.get('/wallet/my'),
          ]);
          setPaymentStats(pmtRes.data.stats || []);
          setRecentPayments(pmtRes.data.data || []);
          setWalletBalance(walletRes.data.data?.wallet?.balance ?? null);
        } catch { /* silent */ }

        if (isBranchAdmin()) {
          try {
            const budgetRes = await budgetService.getBranchBudget();
            setBudgetData(budgetRes.budget);
            if (budgetRes.budget) {
              const b = budgetRes.budget;
              setBudgetSummary({
                summary: {
                  totalAllocated: b.allocatedAmount || 0,
                  totalUsed: b.usedAmount || 0,
                  totalAvailable: b.availableAmount ?? (b.allocatedAmount - b.usedAmount),
                  utilizationPercentage: b.allocatedAmount > 0
                    ? ((b.usedAmount / b.allocatedAmount) * 100).toFixed(2)
                    : 0,
                },
                branchBudgets: [b],
              });
            }
          } catch { /* silent */ }
          if (user?.branchId) {
            try {
              const branchRes = await branchService.getBranchById(user.branchId);
              setBranchInfo(branchRes.branch || branchRes);
            } catch { /* silent */ }
          }
        } else if (centralAdminCheck()) {
          // central_admin (HQ or branch-level) — getMainBudget handles both
          try {
            const summaryRes = await budgetService.getMainBudget();
            setBudgetSummary(summaryRes);
          } catch { /* silent */ }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
        // staggered entrance
        [0,1,2,3,4,5,6,7,8].forEach(i => setTimeout(() => setVisible(p => [...p, i]), i * 120));
      }
    };
    fetchData();
    timerRef.current = setInterval(() => setNow(new Date()), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  // fetch products for inline catalog
  useEffect(() => {
    api.get('/catalog/products', { params: { limit: 1000 } })
      .then(r => {
        const prods = r.data.products || [];
        setProducts(prods);
        browseAllRef.current = [...prods].sort(() => Math.random() - 0.5).slice(0, 16);
      })
      .catch(() => {});
  }, []);

  // IntersectionObserver: fade in toolbar when sentinel leaves viewport top
  useEffect(() => {
    const el = toolbarSentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setToolbarVisible(!entry.isIntersecting),
      { threshold: 0, rootMargin: '0px 0px 0px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [loading]);

  const sec = (i: number): React.CSSProperties => {
    const show = visible.includes(i);
    return show
      ? { opacity: 1, transform: 'translateY(0) scale(1)', transition: 'opacity 0.5s ease, transform 0.5s ease' }
      : { opacity: 0, transform: 'translateY(24px) scale(0.98)' };
  };

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const greetEmoji = hour < 12 ? '☀️' : hour < 17 ? '⚡' : '🌙';
  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  const dateStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const budgetUsedPercent = budgetData
    ? Math.min(100, ((budgetData.allocatedAmount - budgetData.availableAmount) / budgetData.allocatedAmount) * 100)
    : 0;

  const pendingOrders = allOrders.filter(o => ['pending', 'pending_approval'].includes(o.status)).length;
  const inProgressOrders = allOrders.filter(o => ['approved', 'processing', 'shipped'].includes(o.status)).length;
  const completedOrders = allOrders.filter(o => o.status === 'delivered').length;

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800',
      pending_approval: 'bg-amber-100 text-amber-800',
      approved: 'bg-sky-100 text-sky-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-emerald-100 text-emerald-800',
      rejected: 'bg-red-100 text-red-800',
      cancelled: 'bg-slate-100 text-slate-800',
    };
    return styles[status] || 'bg-slate-100 text-slate-800';
  };

  return (
    <div className="space-y-5">
      {/* ── HERO BANNER ── */}
      <div className="relative overflow-hidden rounded-2xl shadow-xl" style={{ ...sec(0), background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #0c4a6e 100%)' }}>
        {/* Animated floating orbs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div style={{ position:'absolute', top:'-20%', right:'-5%', width:320, height:320, borderRadius:'50%', background:'radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)', animation:'float 6s ease-in-out infinite' }} />
          <div style={{ position:'absolute', bottom:'-30%', left:'5%', width:280, height:280, borderRadius:'50%', background:'radial-gradient(circle, rgba(6,182,212,0.2) 0%, transparent 70%)', animation:'float 8s ease-in-out infinite 2s' }} />
          <div style={{ position:'absolute', top:'20%', left:'35%', width:160, height:160, borderRadius:'50%', background:'radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)', animation:'float 5s ease-in-out infinite 1s' }} />
          {/* Grid lines */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.04]" xmlns="http://www.w3.org/2000/svg">
            <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/></pattern></defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative z-10 px-7 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-lg">{greetEmoji}</span>
              <span className="text-white/60 text-xs font-medium uppercase tracking-widest">Procurement Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-1 leading-tight">
              {greeting}, <span style={{ background:'linear-gradient(90deg,#67e8f9,#a78bfa)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{firstName}</span>!
            </h1>
            <p className="text-white/50 text-sm">{dateStr}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {/* Live clock */}
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2.5">
              <Clock className="w-4 h-4 text-cyan-300" />
              <span className="text-white font-mono text-sm font-bold tracking-wider">{timeStr}</span>
            </div>
            {/* Role badge */}
            {isBranchAdmin() && branchInfo && (
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-4 py-2.5">
                <Target className="w-4 h-4 text-emerald-300" />
                <span className="text-white text-xs font-semibold">{branchInfo.branchName || branchInfo.companyName}</span>
              </div>
            )}
            {isCentralAdmin && isCentralAdmin() && (
              <div className="flex items-center gap-2 rounded-xl px-4 py-2.5" style={{ background:'linear-gradient(135deg,rgba(99,102,241,0.4),rgba(168,85,247,0.4))', border:'1px solid rgba(167,139,250,0.4)' }}>
                <Award className="w-4 h-4 text-violet-200" />
                <span className="text-white text-xs font-bold">Central Admin</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
            )}
          </div>
        </div>

        {/* Bottom ticker strip */}
        <div className="relative z-10 border-t border-white/10 px-7 py-2.5 flex items-center gap-6 overflow-hidden">
          <span className="flex items-center gap-1.5 text-white/40 text-[11px] font-semibold uppercase tracking-widest flex-shrink-0">
            <Zap className="w-3 h-3" /> Live
          </span>
          <div className="flex items-center gap-6 text-[11px] text-white/60 overflow-x-auto scrollbar-hide">
            <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />{recentOrders.length} orders tracked</span>
            <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-amber-400" />{pendingOrders} pending action</span>
            <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />{inProgressOrders} in progress</span>
            <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-violet-400" />{completedOrders} delivered</span>
            {budgetData && <span className="flex items-center gap-1.5 flex-shrink-0"><span className="w-1.5 h-1.5 rounded-full bg-pink-400" />Budget: ₹{(budgetData.availableAmount ?? budgetData.available)?.toLocaleString('en-IN')} available</span>}
          </div>
        </div>
      </div>

      {/* ── ORDER ANALYTICS CHART ── */}
      <div style={sec(1)}>
        <OrderStatusDonut orders={allOrders} triggered={visible.includes(1)} navigate={navigate} isBranchAdmin={isBranchAdmin()} budgetSummary={budgetSummary} />
      </div>

      {/* Performance Metrics */}
      <div style={sec(2)} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pending Action Rate */}
        {(() => {
          const pendingCount = allOrders.filter(o => ['pending','pending_approval'].includes(o.status)).length;
          const pendingRate = allOrders.length > 0 ? Math.round((pendingCount / allOrders.length) * 100) : 0;
          const isUrgent = pendingCount > 0;
          return (
            <div className="relative overflow-hidden rounded-2xl p-5 border"
              style={{ borderColor: '#fef9c3', background: 'linear-gradient(135deg,#fefce8 0%,#fffde7 100%)', boxShadow: '0 4px 20px -4px rgba(234,179,8,0.1)' }}>
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(234,179,8,0.12) 0%, transparent 70%)', transform: 'translate(30%,-30%)' }} />
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#fef08a" strokeWidth="8" />
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#eab308"
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 32}`}
                      strokeDashoffset={`${2 * Math.PI * 32 * (1 - pendingRate / 100)}`}
                      transform="rotate(-90 40 40)" style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-sm font-black text-slate-800">{pendingRate}%</span>
                    <span className="text-[9px] text-slate-400">pending</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(234,179,8,0.12)' }}>
                      <Clock className="w-4 h-4" style={{ color: '#ca8a04' }} />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Pending Actions</p>
                      <p className="text-2xl font-black text-slate-900">{pendingCount}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">{pendingCount} of {allOrders.length} orders need action</p>
                  {isUrgent ? (
                    <button onClick={() => navigate('/pending-approvals')}
                      className="mt-2 text-[10px] font-bold px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors">
                      Review now →
                    </button>
                  ) : (
                    <p className="mt-1 text-[10px] font-semibold text-yellow-600">✓ All clear</p>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Approval Rate */}
        <div className="relative overflow-hidden rounded-2xl p-5 border border-violet-100"
          style={{ background: 'linear-gradient(135deg,#f5f3ff 0%,#ede9fe 100%)', boxShadow: '0 4px 20px -4px rgba(139,92,246,0.15)' }}>
          <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)', transform: 'translate(30%,-30%)' }} />
          {(() => {
            const approvedCount = allOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length;
            const approvalRate = allOrders.length > 0 ? Math.round((approvedCount / allOrders.length) * 100) : 0;
            return (
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#ede9fe" strokeWidth="8" />
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#8b5cf6"
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 32}`}
                      strokeDashoffset={`${2 * Math.PI * 32 * (1 - approvalRate / 100)}`}
                      transform="rotate(-90 40 40)" style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-sm font-black text-slate-800">{approvalRate}%</span>
                    <span className="text-[9px] text-slate-400">approved</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(139,92,246,0.12)' }}>
                      <BarChart3 className="w-4 h-4 text-violet-600" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Approval Rate</p>
                      <p className="text-2xl font-black text-slate-900">{approvalRate}%</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">{approvedCount} of {allOrders.length} orders approved</p>
                  <div className="mt-2 flex gap-1.5">
                    {['approved','processing','shipped','delivered'].map(s => {
                      const c = allOrders.filter(o => o.status === s).length;
                      if (!c) return null;
                      return <span key={s} className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">{s}: {c}</span>;
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Completion Rate */}
        {(() => {
          const completionCount = allOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length;
          const completionRate = allOrders.length > 0 ? Math.round((completionCount / allOrders.length) * 100) : 0;
          return (
            <div className="relative overflow-hidden rounded-2xl p-5 border border-cyan-100"
              style={{ background: 'linear-gradient(135deg,#ecfeff 0%,#e0f2fe 100%)', boxShadow: '0 4px 20px -4px rgba(6,182,212,0.15)' }}>
              <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)', transform: 'translate(30%,-30%)' }} />
              <div className="flex items-center gap-4">
                <div className="relative flex-shrink-0">
                  <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#e0f2fe" strokeWidth="8" />
                    <circle cx="40" cy="40" r="32" fill="none" stroke="#06b6d4"
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 32}`}
                      strokeDashoffset={`${2 * Math.PI * 32 * (1 - completionRate / 100)}`}
                      transform="rotate(-90 40 40)" style={{ transition: 'stroke-dashoffset 1s ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-sm font-black text-slate-800">{completionRate}%</span>
                    <span className="text-[9px] text-slate-400">active</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(6,182,212,0.12)' }}>
                      <Truck className="w-4 h-4 text-cyan-600" />
                    </div>
                    <div>
                      <p className="text-[11px] text-slate-500 uppercase tracking-wider font-semibold">Completion Rate</p>
                      <p className="text-2xl font-black text-slate-900">{completionRate}%</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">{completionCount} of {allOrders.length} orders active</p>
                  <div className="mt-2 h-2 bg-cyan-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-1000"
                      style={{ width: `${completionRate}%`, background: 'linear-gradient(90deg,#06b6d4,#0891b2)' }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Mini Analytics — moved above Quick Actions */}
      <div style={sec(3)}>
        <MiniAnalytics />
      </div>

      {/* ── UI ELEMENT 1: Invoice Analytics ── */}
      {(() => {
        const showPrice = !isBranchAdmin();
        const totalAmt   = invoices.reduce((s, i) => s + (i.amount || 0), 0);
        const paidAmt    = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
        const overdueAmt = invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + (i.amount || 0), 0);
        const pendingAmt = invoices.filter(i => ['sent','pending'].includes(i.status)).reduce((s, i) => s + (i.amount || 0), 0);
        const paidPct    = totalAmt > 0 ? Math.round((paidAmt / totalAmt) * 100) : 0;
        const statusCounts = ['paid','sent','overdue','pending','cancelled'].map(s => ({
          name: s.charAt(0).toUpperCase() + s.slice(1),
          value: invoices.filter(i => i.status === s).length,
          color: s === 'paid' ? '#10b981' : s === 'sent' ? '#3b82f6' : s === 'overdue' ? '#ef4444' : s === 'pending' ? '#f59e0b' : '#94a3b8',
        })).filter(s => s.value > 0);
        const recent = invoices.slice(0, 4);

        return (
          <div className="rounded-2xl border border-slate-100 overflow-hidden" style={{ ...sec(4), boxShadow: '0 4px 24px -4px rgba(0,0,0,0.08)' }}>
            {/* Gradient top bar */}
            <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#3b82f6,#8b5cf6,#ec4899)' }} />

            <div className="flex items-center justify-between px-5 py-3.5" style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%)' }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' }}>
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Invoice Analytics</h3>
                  <p className="text-[10px] text-white/40">{invoices.length} invoices · live data</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-[10px] text-white/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
                </span>
                <button onClick={() => navigate('/invoices')}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-white/70 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/30 transition-all ml-2">
                  View All <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* ── BODY: pie left, KPI middle, bar chart right ── */}
            <div className="flex" style={{ minHeight: 340 }}>

              {/* SECTION 1: Collection Rate bar chart — fixed width, left */}
              <div className="relative flex-shrink-0 border-r border-slate-100 flex flex-col" style={{ width: 570 }}>
                <div className="flex items-center justify-between px-5 pt-4 pb-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Collection Rate</p>
                  <button onClick={() => navigate('/invoices')}
                    className="text-[9px] font-bold text-slate-400 hover:text-slate-700 flex items-center gap-0.5 transition-colors">
                    Details <ChevronRight className="w-2.5 h-2.5" />
                  </button>
                </div>
                {invoices.length === 0 ? (
                  <div className="flex items-center justify-center flex-1 text-slate-300 text-xs">No data</div>
                ) : (() => {
                  const bars = [
                    { label: 'Paid',    value: paidAmt,    color: '#10b981' },
                    { label: 'Pending', value: invoices.filter(i => ['sent','pending'].includes(i.status)).reduce((s: number, i: any) => s + (i.amount || 0), 0), color: '#f59e0b' },
                    { label: 'Overdue', value: overdueAmt, color: '#ef4444' },
                  ];
                  const maxVal = Math.max(...bars.map(b => b.value), 1);
                  return (
                    <div className="flex-1 flex items-end gap-3 px-5 pb-4 pt-2">
                      {bars.map((b, i) => {
                        const pct = totalAmt > 0 ? Math.round((b.value / totalAmt) * 100) : 0;
                        const barH = Math.round((b.value / maxVal) * 100);
                        return (
                          <div key={i} className="flex-1 flex flex-col items-center gap-1">
                            <span className="text-[10px] font-black" style={{ color: b.color }}>{pct}%</span>
                            <div className="w-full relative flex items-end rounded-t-lg overflow-hidden bg-slate-100" style={{ height: 200 }}>
                              <div className="absolute bottom-0 left-0 right-0 rounded-t-lg transition-all duration-1000"
                                style={{ height: `${barH}%`, background: b.color }} />
                            </div>
                            <span className="text-[9px] font-semibold text-slate-500 text-center leading-tight">{b.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* RIGHT: KPI cards + pie */}
              <div className="flex-1 flex min-w-0 divide-x divide-slate-100">

                {/* SECTION 2: KPI stacked cards */}
                <div className="flex flex-col justify-between gap-0 px-4 py-4" style={{ width: 260 }}>
                  <div className="flex items-center gap-1.5 mb-3">
                    <FileText className="w-3 h-3 text-slate-400" />
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Invoice Overview</p>
                  </div>
                  <div className="flex flex-col gap-2.5 flex-1 justify-between">
                    {[
                      { label: 'Total Invoices', value: invoices.length, fmt: (v: any) => String(v),                                                   color: '#3b82f6', bg: '#eff6ff' },
                      { label: 'Total Billed',   value: totalAmt,        fmt: (v: any) => showPrice ? `₹${Number(v).toLocaleString('en-IN')}` : '•••', color: '#8b5cf6', bg: '#f5f3ff' },
                      { label: 'Amount Paid',    value: paidAmt,         fmt: (v: any) => showPrice ? `₹${Number(v).toLocaleString('en-IN')}` : '•••', color: '#10b981', bg: '#f0fdf4' },
                      { label: 'Overdue',        value: overdueAmt,      fmt: (v: any) => showPrice ? `₹${Number(v).toLocaleString('en-IN')}` : '•••', color: overdueAmt > 0 ? '#ef4444' : '#94a3b8', bg: overdueAmt > 0 ? '#fef2f2' : '#f8fafc' },
                    ].map((k) => (
                      <div key={k.label} className="flex-1 flex flex-col justify-center rounded-xl px-3 py-2.5" style={{ background: k.bg, border: `1px solid ${k.color}30` }}>
                        <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: k.color }}>{k.label}</p>
                        <p className="text-base font-black text-slate-900 mt-0.5" style={{ fontVariantNumeric: 'tabular-nums' }}>{k.fmt(k.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SECTION 3: Pie donut + legend */}
                <div className="relative flex-shrink-0 flex flex-col flex-1">
                  {invoices.length === 0 ? (
                    <div className="flex items-center justify-center flex-1 text-slate-300 text-xs">No invoices</div>
                  ) : (
                    <div className="relative flex" style={{ height: 340 }}>
                      <div className="flex-1">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={statusCounts} cx="50%" cy={170} innerRadius={88} outerRadius={136}
                              paddingAngle={statusCounts.length > 1 ? 2 : 0} dataKey="value" stroke="none"
                              startAngle={90} endAngle={-270} animationBegin={0} animationDuration={900}>
                              {statusCounts.map((s, i) => <Cell key={i} fill={s.color} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 8, fontSize: 11, color: '#fff' }}
                              formatter={(v: any, n: any) => [`${v} invoices`, n]} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute pointer-events-none" style={{ top: 170, left: 0, right: 120, transform: 'translateY(-50%)', textAlign: 'center' }}>
                          <span className="text-5xl font-black text-slate-900" style={{ fontVariantNumeric: 'tabular-nums' }}>{invoices.length}</span>
                          <p className="text-[14px] font-bold text-slate-400 uppercase tracking-widest">invoices</p>
                        </div>
                      </div>
                      {/* legend: right of pie */}
                      <div className="flex flex-col justify-center gap-3 pr-4" style={{ width: 120 }}>
                        {[
                          { key: 'paid',      label: 'Paid',      color: '#10b981' },
                          { key: 'sent',      label: 'Sent',      color: '#3b82f6' },
                          { key: 'overdue',   label: 'Overdue',   color: '#ef4444' },
                          { key: 'pending',   label: 'Pending',   color: '#f59e0b' },
                          { key: 'cancelled', label: 'Cancelled', color: '#94a3b8' },
                          { key: 'draft',     label: 'Draft',     color: '#cbd5e1' },
                        ].map((m) => (
                          <div key={m.key} className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-sm flex-shrink-0" style={{ background: m.color }} />
                            <span className="text-[13px] font-medium text-slate-600">{m.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* ── UI ELEMENT 2: Payment Analytics ── */}
      {(() => {
        const getStat = (s: string) => paymentStats.find((x: any) => x._id === s) || { total: 0, count: 0 };
        const totalDue   = getStat('pending').total + getStat('invoiced').total + getStat('overdue').total;
        const totalPaid  = getStat('paid').total;
        const overdueAmt = getStat('overdue').total;
        const overdueCount = getStat('overdue').count;
        const grandTotal = totalDue + totalPaid;
        const paidPct    = grandTotal > 0 ? Math.round((totalPaid / grandTotal) * 100) : 0;

        const pmtStatusColors: Record<string, string> = {
          paid: '#10b981', invoiced: '#3b82f6', pending: '#f59e0b', overdue: '#ef4444',
        };
        const pmtStatusBg: Record<string, string> = {
          paid: 'bg-emerald-50 text-emerald-700', invoiced: 'bg-sky-50 text-sky-700',
          pending: 'bg-amber-50 text-amber-700', overdue: 'bg-red-50 text-red-700',
        };

        return (
          <div className="rounded-2xl border border-slate-100 overflow-hidden" style={{ ...sec(5), boxShadow: '0 4px 24px -4px rgba(0,0,0,0.08)' }}>
            {/* Gradient top bar */}
            <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#10b981,#06b6d4,#8b5cf6)', backgroundSize: '200% 100%', animation: 'gradientShift 4s ease infinite' }} />

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3.5" style={{ background: 'linear-gradient(135deg,#0f172a,#064e3b)' }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                  <CreditCard className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Payment Analytics</h3>
                  <p className="text-[10px] text-white/40">{recentPayments.length > 0 ? 'Escrow-secured billing cycles' : 'No payments yet'} · live</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {walletBalance !== null && (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10" style={{ background: 'rgba(16,185,129,0.15)' }}>
                    <Wallet className="w-3 h-3 text-emerald-300" />
                    <span className="text-[11px] font-bold text-emerald-300">₹{walletBalance.toLocaleString('en-IN')}</span>
                    <span className="text-[10px] text-white/40">wallet</span>
                  </div>
                )}
                <button onClick={() => navigate('/payments')}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-white/70 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/30 transition-all">
                  View All <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="bg-white">
              {/* ── TOP ROW: KPI Summary Banner ── */}
              <div className="grid grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Paid',     value: totalPaid,          color: '#10b981', bg: '#f0fdf4', border: '#10b98130', icon: CheckCircle2, sub: `${getStat('paid').count} payments` },
                  { label: 'Outstanding',    value: totalDue,           color: '#f59e0b', bg: '#fffbeb', border: '#f59e0b30', icon: Clock,        sub: `${getStat('pending').count + getStat('invoiced').count} pending` },
                  { label: 'Overdue',        value: overdueAmt,         color: overdueAmt > 0 ? '#ef4444' : '#94a3b8', bg: overdueAmt > 0 ? '#fef2f2' : '#f8fafc', border: overdueAmt > 0 ? '#ef444430' : '#94a3b830', icon: AlertCircle, sub: `${overdueCount} invoice${overdueCount !== 1 ? 's' : ''}` },
                  { label: 'Wallet Balance', value: walletBalance ?? 0, color: '#8b5cf6', bg: '#f5f3ff', border: '#8b5cf630', icon: Wallet,       sub: 'Available funds', onClick: () => navigate('/wallet') },
                ].map((k, i) => (
                  <button key={k.label} onClick={k.onClick ?? (() => navigate('/payments'))}
                    className="relative flex items-center gap-4 p-5 text-left hover:brightness-95 transition-all"
                    style={{ background: k.bg, borderRight: i < 3 ? '1px solid #f1f5f9' : 'none', borderBottom: '1px solid #f1f5f9' }}>
                    {/* left accent bar */}
                    <div className="w-1 self-stretch rounded-full flex-shrink-0" style={{ background: k.color }} />
                    {/* icon */}
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: `${k.color}18` }}>
                      <k.icon className="w-5 h-5" style={{ color: k.color }} />
                    </div>
                    {/* text */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: k.color }}>{k.label}</p>
                      <p className="text-xl font-black text-slate-900 leading-none" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        ₹{(k.value || 0).toLocaleString('en-IN')}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>
                    </div>
                    {/* urgent badge for overdue */}
                    {k.label === 'Overdue' && overdueAmt > 0 && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-500 flex-shrink-0">⚠ Urgent</span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── BOTTOM: payment health + recent payments ── */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-x divide-slate-100">

                {/* Payment Health */}
                <div className="lg:col-span-5 flex flex-col p-5 border-r border-slate-100">
                  <div className="flex items-center gap-1.5 mb-4">
                    <TrendingUp className="w-3 h-3 text-slate-400" />
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Payment Health</p>
                    {grandTotal > 0 && (
                      <span className="ml-auto text-[10px] font-black text-emerald-600">{paidPct}% collected</span>
                    )}
                  </div>
                  <div className="flex flex-col flex-1 justify-between">
                    {[
                      { label: 'Paid',        value: totalPaid,  color: '#10b981' },
                      { label: 'Outstanding', value: totalDue,   color: '#f59e0b' },
                      { label: 'Overdue',     value: overdueAmt, color: '#ef4444' },
                    ].map((m, i) => (
                      <div key={i} className="flex flex-col justify-center rounded-xl px-4 py-3" style={{ background: `${m.color}08`, border: `1px solid ${m.color}20` }}>
                        <div className="flex justify-between text-[11px] mb-2">
                          <span className="font-semibold text-slate-600 flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: m.color }} />
                            {m.label}
                          </span>
                          <span className="font-black text-slate-800">₹{m.value.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="h-2 bg-white rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-1000"
                            style={{ width: `${grandTotal > 0 ? Math.min(100, (m.value / grandTotal) * 100) : 0}%`, background: m.color, transitionDelay: `${i * 150}ms` }} />
                        </div>
                        <p className="text-[10px] mt-1.5" style={{ color: m.color }}>
                          {grandTotal > 0 ? Math.round((m.value / grandTotal) * 100) : 0}% of total
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Payments */}
                <div className="lg:col-span-7 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1.5">
                      <CreditCard className="w-3 h-3 text-slate-400" />
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Recent Payments</p>
                    </div>
                    {overdueAmt > 0 && (
                      <button onClick={() => navigate('/payments')}
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors">
                        ₹{overdueAmt.toLocaleString('en-IN')} overdue →
                      </button>
                    )}
                  </div>
                  {recentPayments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <CreditCard className="w-8 h-8 text-slate-200 mb-2" />
                      <p className="text-xs text-slate-300">No payment records yet</p>
                      <p className="text-[10px] text-slate-300">Generated when billing cycles close</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {recentPayments.map((p, i) => {
                        const color = pmtStatusColors[p.status] || '#94a3b8';
                        const badge = pmtStatusBg[p.status] || 'bg-slate-100 text-slate-600';
                        const inv = p.consolidatedInvoiceId;
                        return (
                          <button key={i} onClick={() => navigate(`/payments/${p._id}`)}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left group border border-slate-100">
                            <div className="w-1.5 h-9 rounded-full flex-shrink-0" style={{ background: color }} />
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}15` }}>
                              <CreditCard className="w-3.5 h-3.5" style={{ color }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 truncate">{p.paymentNumber || inv?.invoiceNumber || 'Payment'}</p>
                              <p className="text-[10px] text-slate-400">
                                {p.dueDate && new Date(p.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                {inv?.paymentTerms && ` · ${inv.paymentTerms}`}
                              </p>
                            </div>
                            <span className="text-[12px] font-black text-slate-800 flex-shrink-0">₹{(p.totalDue || 0).toLocaleString('en-IN')}</span>
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${badge}`}>
                              {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                            </span>
                            <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-slate-500 flex-shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* Quick Actions */}
      <div className="rounded-2xl border border-slate-100 overflow-hidden"
        style={{ ...sec(6), boxShadow: '0 4px 20px -4px rgba(0,0,0,0.06)' }}>
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg,#f8fafc,#ffffff)' }}>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Quick Actions</h2>
          </div>
          <span className="text-[11px] text-slate-400">Jump to any section instantly</span>
        </div>
        <div className="p-4 bg-white">
          <div className={`grid gap-3 ${isBranchAdmin() ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}`}>
            {[
              { label: 'Browse Catalog', sub: 'Explore products',  icon: ShoppingCart, path: '/products',                                           from: '#e0f7fa', to: '#dbeafe', textColor: '#000' },
              { label: 'View Orders',    sub: 'Track requisitions', icon: Package,      path: '/orders',                                             from: '#ede9fe', to: '#e0e7ff', textColor: '#000' },
              { label: 'Budget',         sub: 'Track spending',     icon: Wallet,       path: isBranchAdmin() ? '/branch-budget' : '/budget-overview', from: '#d1fae5', to: '#dcfce7', textColor: '#000' },
              ...(!isBranchAdmin() ? [{ label: 'Manage Users', sub: 'Team management', icon: Users, path: '/manage-users', from: '#fef3c7', to: '#fee2e2', textColor: '#000' }] : []),
            ].map((action, i) => (
              <button key={i} onClick={() => navigate(action.path)}
                className="group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-300"
                style={{ background: `linear-gradient(135deg,${action.from},${action.to})` }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px) scale(1.02)'; (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 32px -8px ${action.from}60`; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = ''; (e.currentTarget as HTMLElement).style.boxShadow = ''; }}
              >
                {/* Shimmer sweep */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.2) 50%, transparent 60%)', backgroundSize: '200% 100%', animation: 'shimmer 1.2s ease forwards' }} />
                {/* Corner circle */}
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
                <div className="absolute -bottom-6 -left-4 w-16 h-16 rounded-full bg-white/5" />
                <div className="relative z-10">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300" style={{ background: 'rgba(0,0,0,0.08)' }}>
                    <action.icon className="w-5 h-5 text-black" />
                  </div>
                  <span className="text-sm font-bold block text-black">{action.label}</span>
                  <span className="text-[10px] mt-0.5 block text-black/70">{action.sub}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── SEAMLESS CATALOG ── */}
      <div className="mt-5">
        {/* sentinel */}
        <div ref={toolbarSentinelRef} />

        {/* sticky toolbar */}
        <div className="sticky top-0 z-20 transition-all duration-500"
          style={{ opacity: toolbarVisible ? 1 : 0, transform: toolbarVisible ? 'translateY(0)' : 'translateY(-8px)', pointerEvents: toolbarVisible ? 'auto' : 'none' }}>
          <div className="bg-white/90 backdrop-blur-md border-b border-slate-200 py-3 flex items-center gap-3 shadow-sm -mx-4 lg:-mx-6 px-4 lg:px-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" placeholder="Search products…" value={productSearch}
                onChange={e => setProductSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
            </div>
            <button onClick={() => navigate('/products')}
              className="flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#06b6d4,#3b82f6)' }}>
              <Grid3X3 className="w-3.5 h-3.5" /> Full Catalog
            </button>
          </div>
        </div>

        {(() => {
          const canSeePrices = user?.userType === 'central_admin' || user?.role === 'central_admin' || user?.role === 'super_admin';

          // derive recently bought: unique products from most recent orders
          const recentlyBoughtIds: string[] = [];
          const seenRecent = new Set<string>();
          [...allOrders]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .forEach(o => (o.items || []).forEach((it: any) => {
              const id = it.productId?._id || it.productId;
              if (id && !seenRecent.has(id)) { seenRecent.add(id); recentlyBoughtIds.push(id); }
            }));
          const recentlyBought = recentlyBoughtIds
            .map(id => products.find(p => p._id === id))
            .filter(Boolean)
            .slice(0, 8);

          // derive frequently bought: products ordered most times
          const freqMap: Record<string, number> = {};
          allOrders.forEach(o => (o.items || []).forEach((it: any) => {
            const id = it.productId?._id || it.productId;
            if (id) freqMap[id] = (freqMap[id] || 0) + (it.quantity || 1);
          }));
          const frequentlyBought = Object.entries(freqMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([id]) => products.find(p => p._id === id))
            .filter(Boolean);

          // browse all: stable random 16 computed once on load
          const q = productSearch.toLowerCase();
          const browseable = productSearch
            ? products.filter(p => p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q))
            : browseAllRef.current;

          const ProductCard = ({ p }: { p: any }) => (
            <div onClick={() => navigate(`/product/${p._id}`)}
              className="group bg-white rounded-2xl border border-slate-100 overflow-hidden hover:border-primary/40 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col shadow-md">
              <div className="h-0.5 w-full gradient-brand" />
              <div className="relative overflow-hidden bg-white" style={{ height: 160 }}>
                {p.images?.[0]?.url
                  ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300" />
                  : <div className="w-full h-full flex items-center justify-center bg-slate-50"><Package className="w-8 h-8 text-slate-300" /></div>
                }
                {!p.inStock && (
                  <div className="absolute inset-0 bg-slate-400/60 flex items-center justify-center">
                    <span className="text-red-600 font-bold text-xs bg-white/90 px-2 py-0.5 rounded-lg">Out of Stock</span>
                  </div>
                )}
              </div>
              <div className="p-2.5 flex flex-col flex-1">
                {p.brand && <p className="text-[10px] font-bold text-slate-400">{p.brand}</p>}
                <p className="text-[11px] font-bold text-slate-900 flex-1">{p.name}</p>
                {canSeePrices && p.customPrice
                  ? <p className="text-sm font-bold text-slate-900 mt-1">₹{p.customPrice.toLocaleString('en-IN')}</p>
                  : <p className="text-[10px] text-slate-400 italic mt-1">Price on request</p>
                }
                <button
                  onClick={e => { e.stopPropagation(); if (p.inStock) addItem(p, p.minOrderQty || 1); }}
                  disabled={!p.inStock}
                  className="mt-2 w-full flex items-center justify-center gap-1 gradient-brand text-white py-1.5 rounded-lg text-[10px] font-semibold hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                  <ShoppingCart className="w-3 h-3" /> Add to Requisition
                </button>
              </div>
            </div>
          );

          const SectionHeader = ({ title, sub, icon, color, onViewAll }: { title: string; sub: string; icon: React.ReactNode; color: string; onViewAll?: () => void }) => (
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: color }}>
                  {icon}
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">{title}</h2>
                  <p className="text-xs text-slate-400">{sub}</p>
                </div>
              </div>
              {onViewAll && (
                <button onClick={onViewAll} className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors">
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );

          return (
            <div className="space-y-10 px-2 lg:px-3 -mt-14">

              {/* 1. Recently Bought */}
              {recentlyBought.length > 0 && (
                <div>
                  <SectionHeader
                    title="Recently Bought"
                    sub={`${recentlyBought.length} products from your recent orders`}
                    icon={<Clock className="w-4 h-4 text-white" />}
                    color="linear-gradient(135deg,#06b6d4,#3b82f6)"
                    onViewAll={() => navigate('/orders')}
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {recentlyBought.map(p => <ProductCard key={p._id} p={p} />)}
                  </div>
                </div>
              )}

              {/* 2. Most Frequently Bought */}
              {frequentlyBought.length > 0 && (
                <div>
                  <SectionHeader
                    title="Most Frequently Bought"
                    sub={`Based on your order history`}
                    icon={<TrendingUp className="w-4 h-4 text-white" />}
                    color="linear-gradient(135deg,#8b5cf6,#6366f1)"
                    onViewAll={() => navigate('/products')}
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {frequentlyBought.map(p => <ProductCard key={p._id} p={p} />)}
                  </div>
                </div>
              )}

              {/* 3. Browse All Products */}
              <div>
                <button onClick={() => navigate('/products')}
                  className="mt-6 w-full flex items-center justify-center gap-2 text-white py-3.5 rounded-2xl text-sm font-bold shadow-lg hover:opacity-90 transition-all"
                  style={{ background: 'linear-gradient(135deg,#0f172a,#1e1b4b)' }}>
                  <Grid3X3 className="w-4 h-4" /> View all {products.length} products in full catalog
                </button>
              </div>

            </div>
          );
        })()}
      </div>

    </div>
  );
}
