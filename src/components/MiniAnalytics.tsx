import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, ShoppingCart, IndianRupee, Target,
  ArrowUpRight, ArrowDownRight, ChevronRight, Activity, Package,
  Layers, ExternalLink
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { orderService } from '@/services/orderService';
import { useAuthStore } from '@/stores/authStore';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:          { label: 'Pending',    color: '#f59e0b' },
  pending_approval: { label: 'Pending',    color: '#f59e0b' },
  approved:         { label: 'Approved',   color: '#3b82f6' },
  processing:       { label: 'Processing', color: '#8b5cf6' },
  shipped:          { label: 'Shipped',    color: '#06b6d4' },
  delivered:        { label: 'Delivered',  color: '#10b981' },
  completed:        { label: 'Completed',  color: '#10b981' },
  cancelled:        { label: 'Cancelled',  color: '#ef4444' },
  rejected:         { label: 'Rejected',   color: '#ef4444' },
};

const CAT_COLORS = ['#06b6d4', '#8b5cf6', '#f59e0b', '#10b981', '#ec4899', '#f97316'];

function Tip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xl text-xs min-w-[120px]">
      <p className="font-semibold text-slate-500 mb-1.5 border-b border-slate-100 pb-1">{label}</p>
      {payload.map((e: any, i: number) => (
        <p key={i} className="font-bold flex justify-between gap-3 mt-0.5" style={{ color: e.color ?? e.fill }}>
          <span>{e.name}</span>
          <span>
            {String(e.name).toLowerCase().includes('spent') || String(e.name).toLowerCase().includes('amount') ? '₹' : ''}
            {Number(e.value).toLocaleString('en-IN')}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function MiniAnalytics() {
  const navigate = useNavigate();
  const { isBranchAdmin } = useAuthStore();
  const branchAdmin = isBranchAdmin();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { const r = await orderService.getOrders(); setOrders(r.orders || []); }
      catch { /* silent */ }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= now);
  }, [orders]);

  const prevFiltered = useMemo(() => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    const start = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
    return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) < end);
  }, [orders]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const spent = filtered.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0);
    const avg = total > 0 ? spent / total : 0;
    const done = filtered.filter(o => ['delivered', 'completed'].includes(o.status)).length;
    const rate = total > 0 ? (done / total) * 100 : 0;
    const prevTotal = prevFiltered.length;
    const prevSpent = prevFiltered.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0);
    const orderGrowth = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;
    const spentGrowth = prevSpent > 0 ? ((spent - prevSpent) / prevSpent) * 100 : null;
    const totalItems = filtered.reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0);
    const pendingCount = filtered.filter(o => ['pending', 'pending_approval'].includes(o.status)).length;
    return { total, spent, avg, rate, orderGrowth, spentGrowth, totalItems, pendingCount };
  }, [filtered, prevFiltered]);

  const monthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 3 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (2 - i), 1);
      const mo = filtered.filter(o => {
        const od = new Date(o.createdAt);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      });
      return {
        name: MONTHS[d.getMonth()],
        Orders: mo.length,
        Spent: Math.round(mo.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0)),
        Items: mo.reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0),
      };
    });
  }, [filtered]);

  const statusData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => { m[o.status] = (m[o.status] || 0) + 1; });
    return Object.entries(m).map(([s, v]) => ({
      name: STATUS_CONFIG[s]?.label || s, value: v, color: STATUS_CONFIG[s]?.color || '#94a3b8',
    }));
  }, [filtered]);

  const catData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => (o.items || []).forEach((it: any) => {
      const key = it.name || it.sku || 'Unknown';
      m[key] = (m[key] || 0) + (branchAdmin
        ? (it.quantity || 1)
        : (it.totalAmount ?? (it.quantity * (it.unitPrice || 0))));
    }));
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const tot = sorted.reduce((s, [, v]) => s + v, 0);
    return sorted.map(([name, value], i) => ({
      name, value: Math.round(value),
      pct: tot > 0 ? Math.round((value / tot) * 100) : 0,
      color: CAT_COLORS[i % CAT_COLORS.length],
    }));
  }, [filtered, branchAdmin]);

  const kpis = branchAdmin ? [
    { label: 'Total Orders',    value: stats.total,            fmt: (v: any) => String(v),                                   icon: ShoppingCart, color: '#06b6d4', change: stats.orderGrowth },
    { label: 'Items Ordered',   value: stats.totalItems,       fmt: (v: any) => String(v),                                   icon: Package,      color: '#10b981', change: null },
    { label: 'Completion Rate', value: stats.rate,             fmt: (v: any) => `${Number(v).toFixed(0)}%`,                  icon: Target,       color: '#8b5cf6', change: null },
    { label: 'Pending Action',  value: stats.pendingCount,     fmt: (v: any) => String(v),                                   icon: Activity,     color: '#f59e0b', change: null },
  ] : [
    { label: 'Total Orders',    value: stats.total,            fmt: (v: any) => String(v),                                   icon: ShoppingCart, color: '#06b6d4', change: stats.orderGrowth },
    { label: 'Total Spent',     value: stats.spent,            fmt: (v: any) => `₹${Number(v).toLocaleString('en-IN')}`,     icon: IndianRupee,  color: '#10b981', change: stats.spentGrowth },
    { label: 'Avg Order Value', value: Math.round(stats.avg), fmt: (v: any) => `₹${Number(v).toLocaleString('en-IN')}`,     icon: TrendingUp,   color: '#f59e0b', change: null },
    { label: 'Completion Rate', value: stats.rate,             fmt: (v: any) => `${Number(v).toFixed(0)}%`,                  icon: Target,       color: '#8b5cf6', change: null },
  ];

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-100 overflow-hidden" style={{ boxShadow: '0 4px 20px -4px rgba(0,0,0,0.06)' }}>
        <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#06b6d4,#8b5cf6,#10b981)', backgroundSize: '200% 100%', animation: 'gradientShift 4s ease infinite' }} />
        <div className="flex items-center justify-center h-48">
          <div className="text-center">
            <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin mx-auto mb-2" style={{ borderColor: '#06b6d4', borderTopColor: 'transparent' }} />
            <p className="text-xs text-slate-400 font-medium">Loading analytics…</p>
          </div>
        </div>
      </div>
    );
  }

  const trendColor = branchAdmin ? '#10b981' : '#06b6d4';
  const trendKey = branchAdmin ? 'Items' : 'Spent';
  const trendLabel = branchAdmin ? 'Items Ordered' : 'Amount Spent';

  return (
    <div className="rounded-2xl border border-slate-100 overflow-hidden" style={{ boxShadow: '0 4px 24px -4px rgba(0,0,0,0.08)' }}>
      {/* Animated rainbow top bar */}
      <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#06b6d4,#8b5cf6,#10b981,#f59e0b,#06b6d4)', backgroundSize: '300% 100%', animation: 'gradientShift 5s ease infinite' }} />

      {/* Dark header */}
      <div className="flex items-center justify-between px-5 py-3.5" style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#06b6d4,#8b5cf6)' }}>
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Analytics Overview</h3>
            <p className="text-[10px] text-white/40">Last 3 months · live data</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-[10px] text-white/40">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
          </span>
          <button onClick={() => navigate('/analytics')}
            className="flex items-center gap-1.5 text-[11px] font-bold text-white/70 hover:text-white px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/30 transition-all ml-2">
            Full View <ExternalLink className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="bg-white">
        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-slate-100">
          {kpis.map((k, i) => (
            <button key={k.label} onClick={() => navigate('/analytics')}
              className="relative p-4 text-left hover:bg-slate-50/80 transition-colors"
              style={{ borderRight: i < 3 ? '1px solid #f1f5f9' : 'none' }}>
              <div className="absolute top-0 left-0 w-full h-0.5" style={{ background: k.color }} />
              <div className="flex items-center justify-between mb-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${k.color}15` }}>
                  <k.icon className="w-3.5 h-3.5" style={{ color: k.color }} />
                </div>
                {k.change != null && (
                  <span className={`flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${k.change >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'}`}>
                    {k.change >= 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                    {Math.abs(k.change).toFixed(0)}%
                  </span>
                )}
              </div>
              <p className="text-base font-black text-slate-900 leading-none mb-0.5">{k.fmt(k.value)}</p>
              <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wide">{k.label}</p>
            </button>
          ))}
        </div>

        <div className="p-5 space-y-5">

          {/* ── GRAPH 1 + 2: Trend & Orders side by side ── */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

            {/* Graph 1: Spending / Items Trend */}
            <div className="lg:col-span-3 rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/analytics')}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: `${trendColor}15` }}>
                    <TrendingUp className="w-3.5 h-3.5" style={{ color: trendColor }} />
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{branchAdmin ? 'Items Ordered Trend' : 'Spending Trend'}</p>
                </div>
                <p className="text-[10px] text-slate-400">3 months</p>
              </div>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={trendColor} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={trendColor} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false}
                      tickFormatter={branchAdmin ? undefined : (v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)} />
                    <Tooltip content={<Tip />} />
                    <Area type="monotone" dataKey={trendKey} name={trendLabel} stroke={trendColor} strokeWidth={2.5}
                      fill="url(#trendGrad)"
                      dot={{ r: 4, fill: trendColor, stroke: '#fff', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: trendColor, stroke: '#fff', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Graph 2: Monthly Orders bar chart */}
            <div className="lg:col-span-2 rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/analytics')}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#8b5cf615' }}>
                    <Package className="w-3.5 h-3.5 text-violet-500" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700">Monthly Orders</p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-violet-600">{stats.total} total</span>
              </div>
              <div className="h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} barCategoryGap="30%">
                    <defs>
                      <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#7c3aed" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<Tip />} cursor={{ fill: 'rgba(139,92,246,0.04)', radius: 6 }} />
                    <Bar dataKey="Orders" name="Orders" fill="url(#barGrad)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* ── GRAPH 3: Status donut + legend ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/analytics')}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#f59e0b15' }}>
                  <Activity className="w-3.5 h-3.5 text-amber-500" />
                </div>
                <p className="text-xs font-semibold text-slate-700">Order Status</p>
              </div>
              {statusData.length > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="relative flex-shrink-0" style={{ width: 96, height: 96 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={28} outerRadius={44}
                          paddingAngle={3} dataKey="value" stroke="#fff" strokeWidth={2}>
                          {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip content={<Tip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-base font-black text-slate-900 leading-none">{stats.total}</p>
                      <p className="text-[8px] text-slate-400 font-semibold uppercase">orders</p>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {statusData.slice(0, 5).map((s, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                        <span className="text-[10px] text-slate-500 flex-1 truncate">{s.name}</span>
                        <span className="text-[10px] font-bold text-slate-700">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="h-24 flex items-center justify-center text-xs text-slate-300">No data</div>
              )}
            </div>

            {/* Graph 4: Top products / categories pie + ranked list */}
            {catData.length > 0 && (
              <div className="lg:col-span-5 rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/analytics')}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#10b98115' }}>
                      <Layers className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                    <p className="text-xs font-semibold text-slate-700">{branchAdmin ? 'Top Products' : 'Top Categories'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0" style={{ width: 100, height: 100 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={catData} cx="50%" cy="50%" outerRadius={46}
                          dataKey="value" stroke="#fff" strokeWidth={2}>
                          {catData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip content={<Tip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {catData.map((c, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.color }} />
                        <span className="text-[11px] text-slate-600 flex-1 truncate">{c.name}</span>
                        <span className="text-[11px] font-bold" style={{ color: c.color }}>{c.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Graph 5: Quick metrics bars */}
            <div className="lg:col-span-3 rounded-xl border border-slate-100 p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/analytics')}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#ec489915' }}>
                  <Activity className="w-3.5 h-3.5 text-pink-500" />
                </div>
                <p className="text-xs font-semibold text-slate-700">Quick Metrics</p>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Fulfillment Rate', value: `${stats.rate.toFixed(0)}%`, color: '#10b981', pct: stats.rate },
                  { label: 'In Progress', value: `${filtered.filter(o => ['approved','processing','shipped'].includes(o.status)).length}`, color: '#8b5cf6', pct: stats.total > 0 ? (filtered.filter(o => ['approved','processing','shipped'].includes(o.status)).length / stats.total) * 100 : 0 },
                  { label: 'Pending Action', value: `${stats.pendingCount}`, color: '#f59e0b', pct: stats.total > 0 ? (stats.pendingCount / stats.total) * 100 : 0 },
                ].map((m, i) => (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] text-slate-500">{m.label}</span>
                      <span className="text-[11px] font-bold text-slate-800">{m.value}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${Math.min(100, m.pct)}%`, background: m.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer nav */}
        <div className="border-t border-slate-100 px-5 py-2.5 flex items-center gap-4 bg-slate-50/60">
          <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Go to:</span>
          {[
            { label: 'Orders', path: '/orders' },
            { label: 'Invoices', path: '/invoices' },
            { label: 'Payments', path: '/payments' },
            { label: 'Analytics', path: '/analytics' },
          ].map(l => (
            <button key={l.path} onClick={() => navigate(l.path)}
              className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-0.5 transition-colors">
              {l.label} <ChevronRight className="w-2.5 h-2.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
