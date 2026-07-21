import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, ShoppingCart, IndianRupee, Target,
  ArrowUpRight, ArrowDownRight, ChevronRight, Layers, Activity, Package
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { orderService } from '@/services/orderService';
import { useAuthStore } from '@/stores/authStore';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending: { label: 'Pending', color: '#f59e0b' },
  pending_approval: { label: 'Pending', color: '#f59e0b' },
  approved: { label: 'Approved', color: '#3b82f6' },
  processing: { label: 'Processing', color: '#8b5cf6' },
  shipped: { label: 'Shipped', color: '#06b6d4' },
  delivered: { label: 'Delivered', color: '#10b981' },
  completed: { label: 'Completed', color: '#10b981' },
  cancelled: { label: 'Cancelled', color: '#ef4444' },
  rejected: { label: 'Rejected', color: '#ef4444' },
};

const CATEGORY_COLORS = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#06b6d4', '#ec4899'];

function MiniTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs">
      <p className="font-medium text-slate-500 mb-1">{label}</p>
      {payload.map((e: any, i: number) => (
        <p key={i} className="font-semibold" style={{ color: e.color ?? e.fill }}>
          {e.name}: {String(e.name).toLowerCase().includes('spent') || String(e.name).toLowerCase().includes('amount') ? '₹' : ''}
          {Number(e.value).toLocaleString('en-IN')}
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

  // Last 3 months data
  const filtered = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
    return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= now);
  }, [orders]);

  // Previous 3 months for comparison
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
    const done = filtered.filter(o => o.status === 'delivered' || o.status === 'completed').length;
    const rate = total > 0 ? (done / total) * 100 : 0;
    const prevTotal = prevFiltered.length;
    const prevSpent = prevFiltered.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0);
    const orderGrowth = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null;
    const spentGrowth = prevSpent > 0 ? ((spent - prevSpent) / prevSpent) * 100 : null;
    return { total, spent, avg, rate, orderGrowth, spentGrowth };
  }, [filtered, prevFiltered]);

  const monthly = useMemo(() => {
    const now = new Date();
    const result: { name: string; Orders: number; Spent: number; Items: number }[] = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthOrders = filtered.filter(o => {
        const od = new Date(o.createdAt);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      });
      result.push({
        name: MONTHS[d.getMonth()],
        Orders: monthOrders.length,
        Spent: Math.round(monthOrders.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0)),
        Items: monthOrders.reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0),
      });
    }
    return result;
  }, [filtered]);

  const statusData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => { m[o.status] = (m[o.status] || 0) + 1; });
    return Object.entries(m).map(([s, v]) => ({
      name: STATUS_CONFIG[s]?.label || s,
      value: v,
      color: STATUS_CONFIG[s]?.color || '#94a3b8'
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
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length]
    }));
  }, [filtered, branchAdmin]);

  const goAnalytics = () => navigate('/analytics');

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 p-6">
        <div className="flex items-center justify-center h-40">
          <div className="text-center">
            <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading analytics…</p>
          </div>
        </div>
      </div>
    );
  }

  const totalItems = filtered.reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0);
  const pendingCount = filtered.filter(o => ['pending','pending_approval'].includes(o.status)).length;

  const kpis = branchAdmin ? [
    { label: 'Total Orders',    value: stats.total,   fmt: (v: any) => v,                           icon: ShoppingCart, color: '#0ea5e9', change: stats.orderGrowth },
    { label: 'Items Ordered',   value: totalItems,    fmt: (v: any) => v,                           icon: Package,      color: '#10b981', change: null },
    { label: 'Completion Rate', value: stats.rate,    fmt: (v: any) => `${Number(v).toFixed(0)}%`, icon: Target,       color: '#8b5cf6', change: null },
    { label: 'Pending Action',  value: pendingCount,  fmt: (v: any) => v,                           icon: Activity,     color: '#f59e0b', change: null },
  ] : [
    { label: 'Total Orders',    value: stats.total,           fmt: (v: any) => v,                                       icon: ShoppingCart, color: '#0ea5e9', change: stats.orderGrowth },
    { label: 'Total Spent',     value: stats.spent,           fmt: (v: any) => `₹${Number(v).toLocaleString('en-IN')}`, icon: IndianRupee,  color: '#10b981', change: stats.spentGrowth },
    { label: 'Avg Order Value', value: Math.round(stats.avg), fmt: (v: any) => `₹${Number(v).toLocaleString('en-IN')}`, icon: TrendingUp,   color: '#f59e0b', change: null },
    { label: 'Completion Rate', value: stats.rate,            fmt: (v: any) => `${Number(v).toFixed(0)}%`,              icon: Target,       color: '#8b5cf6', change: null },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100" style={{ background: 'linear-gradient(135deg,#f8fafc 0%,#ffffff 100%)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' }}>
            <BarChart3 className="w-4.5 h-4.5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Analytics Overview</h3>
            <p className="text-[11px] text-slate-400">Last 3 months performance summary</p>
          </div>
        </div>
        <button onClick={goAnalytics} className="flex items-center gap-1.5 text-xs font-semibold text-white px-3.5 py-1.5 rounded-lg shadow-sm hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' }}>
          Detailed View <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="p-6 space-y-5">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((k) => (
            <div
              key={k.label}
              onClick={goAnalytics}
              className="relative cursor-pointer p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-md transition-all duration-200 group overflow-hidden"
            >
              {/* Subtle accent */}
              <div className="absolute top-0 left-0 w-full h-0.5 rounded-t-xl" style={{ background: k.color }} />
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${k.color}12` }}>
                  <k.icon className="w-4 h-4" style={{ color: k.color }} />
                </div>
                {k.change !== null && k.change !== undefined && (
                  <span className={`flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    k.change >= 0 ? 'text-emerald-600 bg-emerald-50' : 'text-red-500 bg-red-50'
                  }`}>
                    {k.change >= 0 ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
                    {Math.abs(k.change).toFixed(0)}%
                  </span>
                )}
              </div>
              <p className="text-lg font-extrabold text-slate-900 leading-tight">{k.fmt(k.value)}</p>
              <p className="text-[10px] text-slate-400 font-medium mt-1 uppercase tracking-wide">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Spending Trend / Items Trend */}
          <div className="lg:col-span-5 cursor-pointer rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all" onClick={goAnalytics}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: branchAdmin ? '#10b98112' : '#0ea5e912' }}>
                  <TrendingUp className="w-3.5 h-3.5" style={{ color: branchAdmin ? '#10b981' : '#0ea5e9' }} />
                </div>
                <p className="text-xs font-semibold text-slate-700">{branchAdmin ? 'Items Ordered Trend' : 'Spending Trend'}</p>
              </div>
              <p className="text-[10px] text-slate-400">3 months</p>
            </div>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="miniTrendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={branchAdmin ? '#10b981' : '#0ea5e9'} stopOpacity={0.2} />
                      <stop offset="100%" stopColor={branchAdmin ? '#10b981' : '#0ea5e9'} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false}
                    tickFormatter={branchAdmin ? undefined : (v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)} />
                  <Tooltip content={<MiniTooltip />} />
                  {branchAdmin
                    ? <Area type="monotone" dataKey="Items" name="Items Ordered" stroke="#10b981" strokeWidth={2.5}
                        fill="url(#miniTrendGrad)" dot={{ r: 4, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }} />
                    : <Area type="monotone" dataKey="Spent" name="Amount Spent" stroke="#0ea5e9" strokeWidth={2.5}
                        fill="url(#miniTrendGrad)" dot={{ r: 4, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }}
                        activeDot={{ r: 5, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 2 }} />
                  }
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Orders Bar Chart */}
          <div className="lg:col-span-4 cursor-pointer rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all" onClick={goAnalytics}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#8b5cf612' }}>
                  <Package className="w-3.5 h-3.5 text-violet-500" />
                </div>
                <p className="text-xs font-semibold text-slate-700">Monthly Orders</p>
              </div>
              <p className="text-[10px] text-slate-400">{stats.total} total</p>
            </div>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 4, right: 4, left: -10, bottom: 0 }} barCategoryGap="30%">
                  <defs>
                    <linearGradient id="miniBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a78bfa" />
                      <stop offset="100%" stopColor="#7c3aed" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<MiniTooltip />} cursor={{ fill: '#f8fafc', radius: 6 }} />
                  <Bar dataKey="Orders" name="Orders" fill="url(#miniBarGrad)" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Pie Chart */}
          <div className="lg:col-span-3 cursor-pointer rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all" onClick={goAnalytics}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#f59e0b12' }}>
                <Activity className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <p className="text-xs font-semibold text-slate-700">Status</p>
            </div>
            {statusData.length > 0 ? (
              <>
                <div className="relative h-24">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={28} outerRadius={44}
                        paddingAngle={3} dataKey="value" stroke="#fff" strokeWidth={2}>
                        {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip content={<MiniTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-base font-extrabold text-slate-900 leading-none">{stats.total}</p>
                    <p className="text-[8px] text-slate-400 font-medium uppercase">orders</p>
                  </div>
                </div>
                {/* Legend */}
                <div className="mt-2 space-y-1">
                  {statusData.slice(0, 4).map(s => (
                    <div key={s.name} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                      <span className="text-[10px] text-slate-500 flex-1 truncate">{s.name}</span>
                      <span className="text-[10px] font-bold text-slate-700">{s.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-36 flex items-center justify-center text-xs text-slate-300">No data</div>
            )}
          </div>
        </div>

        {/* Bottom Row: Category Breakdown + Quick Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Top Products / Categories */}
          {catData.length > 0 && (
            <div className="cursor-pointer rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all" onClick={goAnalytics}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#10b98112' }}>
                    <Layers className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{branchAdmin ? 'Top Products' : 'Top Categories'}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-28 h-28 flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={catData} cx="50%" cy="50%" outerRadius={50}
                        dataKey="value" stroke="#fff" strokeWidth={2}>
                        {catData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                      <Tooltip content={<MiniTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1.5">
                  {catData.map(cat => (
                    <div key={cat.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                      <span className="text-[11px] text-slate-600 flex-1 truncate">{cat.name}</span>
                      <span className="text-[11px] font-bold text-slate-800">{cat.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Quick Metrics */}
          <div className="cursor-pointer rounded-xl border border-slate-100 p-4 hover:shadow-md transition-all" onClick={goAnalytics}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: '#ec489912' }}>
                  <Activity className="w-3.5 h-3.5 text-pink-500" />
                </div>
                <p className="text-xs font-semibold text-slate-700">Quick Metrics</p>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Fulfillment Rate', value: `${stats.rate.toFixed(0)}%`, color: '#10b981', pct: stats.rate },
                { label: 'In Progress', value: `${filtered.filter(o => ['approved','processing','shipped'].includes(o.status)).length} orders`, color: '#8b5cf6', pct: stats.total > 0 ? (filtered.filter(o => ['approved','processing','shipped'].includes(o.status)).length / stats.total) * 100 : 0 },
                { label: 'Pending Action', value: `${filtered.filter(o => ['pending','pending_approval'].includes(o.status)).length} orders`, color: '#f59e0b', pct: stats.total > 0 ? (filtered.filter(o => ['pending','pending_approval'].includes(o.status)).length / stats.total) * 100 : 0 },
              ].map(m => (
                <div key={m.label}>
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
    </div>
  );
}
