import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, Package, DollarSign, ArrowUpRight, ArrowDownRight,
  Activity, Target, Clock, Download, ChevronRight, Layers,
  ShoppingCart, CheckCircle2, XCircle, Truck, FileText,
  IndianRupee
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import Header from '@/components/Header';
import { orderService } from '@/services/orderService';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  pending:    { label: 'Pending',    color: '#f59e0b' },
  approved:   { label: 'Approved',   color: '#3b82f6' },
  processing: { label: 'Processing', color: '#8b5cf6' },
  shipped:    { label: 'Shipped',    color: '#06b6d4' },
  delivered:  { label: 'Delivered',  color: '#10b981' },
  completed:  { label: 'Completed',  color: '#10b981' },
  cancelled:  { label: 'Cancelled',  color: '#ef4444' },
  rejected:   { label: 'Rejected',   color: '#ef4444' },
};

const PALETTE = ['#0ea5e9', '#8b5cf6', '#f59e0b', '#10b981', '#06b6d4', '#ec4899'];

/* ── helpers ── */
function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white border border-slate-200 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, sub, color }: { icon: any; title: string; sub: string; color: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
        <Icon className="w-[18px] h-[18px]" style={{ color }} />
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-800">{title}</p>
        <p className="text-xs text-slate-400">{sub}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || { label: status, color: '#94a3b8' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: `${cfg.color}15`, color: cfg.color }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: cfg.color }} />
      {cfg.label}
    </span>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xl">
      <p className="text-xs font-medium text-slate-500 mb-1.5">{label}</p>
      {payload.map((e: any, i: number) => (
        <p key={i} className="text-sm font-bold" style={{ color: e.color ?? e.fill }}>
          {e.name}: {String(e.name).toLowerCase().includes('spent') || String(e.name).toLowerCase().includes('amount') ? '₹' : ''}
          {Number(e.value).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

/* ── page ── */
export default function AnalyticsPage() {
  const navigate = useNavigate();
  const [loading, setLoading]       = useState(true);
  const [orders, setOrders]         = useState<any[]>([]);
  const [selectedYear, setYear]     = useState(new Date().getFullYear());

  useEffect(() => {
    (async () => {
      try { const r = await orderService.getOrders(); setOrders(r.orders || []); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered  = useMemo(() => orders.filter(o => new Date(o.createdAt).getFullYear() === selectedYear), [orders, selectedYear]);
  const prevYear  = useMemo(() => orders.filter(o => new Date(o.createdAt).getFullYear() === selectedYear - 1), [orders, selectedYear]);

  const stats = useMemo(() => {
    const total      = filtered.length;
    const spent      = filtered.reduce((s, o) => s + (o.totals?.grandTotal || o.totalAmount || 0), 0);
    const avg        = total > 0 ? spent / total : 0;
    const done       = filtered.filter(o => o.status === 'delivered' || o.status === 'completed').length;
    const rate       = total > 0 ? (done / total) * 100 : 0;
    const pTotal     = prevYear.length;
    const pSpent     = prevYear.reduce((s, o) => s + (o.totals?.grandTotal || o.totalAmount || 0), 0);
    return {
      total, spent, avg, rate,
      orderGrowth: pTotal > 0 ? ((total - pTotal) / pTotal) * 100 : null,
      spentGrowth: pSpent > 0 ? ((spent - pSpent) / pSpent) * 100 : null,
    };
  }, [filtered, prevYear]);

  const monthly = useMemo(() => {
    const m: Record<number, { o: number; s: number }> = {};
    for (let i = 0; i < 12; i++) m[i] = { o: 0, s: 0 };
    filtered.forEach(o => { const idx = new Date(o.createdAt).getMonth(); m[idx].o++; m[idx].s += o.totals?.grandTotal || o.totalAmount || 0; });
    return MONTHS.map((name, i) => ({ name, Orders: m[i].o, Spent: Math.round(m[i].s) }));
  }, [filtered]);

  const statusData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => { m[o.status] = (m[o.status] || 0) + 1; });
    return Object.entries(m).map(([s, v]) => ({ name: STATUS_CONFIG[s]?.label || s, value: v, color: STATUS_CONFIG[s]?.color || '#94a3b8' }));
  }, [filtered]);

  const catData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => (o.items || []).forEach((it: any) => {
      const c = it.category || it.productId?.category || 'Other';
      m[c] = (m[c] || 0) + (it.totalPrice || it.quantity * (it.unitPrice || 0));
    }));
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const tot = sorted.reduce((s, [, v]) => s + v, 0);
    return sorted.map(([name, value], i) => ({ name, value: Math.round(value), pct: tot > 0 ? Math.round((value / tot) * 100) : 0, color: PALETTE[i % PALETTE.length] }));
  }, [filtered]);

  const years = useMemo(() => {
    const s = new Set(orders.map(o => new Date(o.createdAt).getFullYear()));
    s.add(new Date().getFullYear());
    return [...s].sort((a, b) => b - a);
  }, [orders]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ selectedYear, stats, monthly, statusData, catData }, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'), { href: url, download: `analytics-${selectedYear}.json` });
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  /* ── loading ── */
  if (loading) return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, hsl(220,28%,95%) 0%, hsl(240,22%,96%) 40%, hsl(260,20%,96%) 70%, hsl(220,25%,95%) 100%)' }}>
      <Header />
      <div className="flex items-center justify-center py-40">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading analytics…</p>
        </div>
      </div>
    </div>
  );

  const kpis = [
    { label: 'Total Orders',     value: stats.total,                              fmt: (v: any) => v,                                    icon: ShoppingCart, change: stats.orderGrowth, from: '#0ea5e9', to: '#0284c7' },
    { label: 'Total Spent',      value: stats.spent,                              fmt: (v: any) => `₹${Number(v).toLocaleString()}`,      icon: IndianRupee,   change: stats.spentGrowth, from: '#10b981', to: '#059669' },
    { label: 'Avg Order Value',  value: Math.round(stats.avg),                    fmt: (v: any) => `₹${Number(v).toLocaleString()}`,      icon: TrendingUp,   change: null,              from: '#f59e0b', to: '#d97706' },
    { label: 'Completion Rate',  value: stats.rate,                               fmt: (v: any) => `${Number(v).toFixed(1)}%`,            icon: Target,       change: null,              from: '#8b5cf6', to: '#7c3aed' },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, hsl(220,28%,95%) 0%, hsl(240,22%,96%) 40%, hsl(260,20%,96%) 70%, hsl(220,25%,95%) 100%)' }}>
      <Header />

      {/* ── page header ── */}
      <div className="border-b" style={{ background: 'linear-gradient(135deg, hsl(220,30%,93%) 0%, hsl(250,24%,94%) 50%, hsl(260,22%,94%) 100%)', borderColor: 'hsl(220,20%,88%)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <button onClick={() => navigate('/home')} className="hover:text-primary transition-colors">Dashboard</button>
                <ChevronRight className="w-3 h-3" />
                <span className="text-slate-600 font-medium">Analytics</span>
              </nav>
              <h1 className="text-xl font-bold text-slate-900">Analytics & Insights</h1>
              <p className="text-slate-400 text-xs mt-0.5">Procurement performance · {selectedYear}</p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedYear}
                onChange={e => setYear(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white text-slate-700 text-sm py-2 px-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer shadow-sm"
              >
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg,#0ea5e9,#8b5cf6)' }}
              >
                <Download className="w-4 h-4" /> Export
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ── KPI cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="relative rounded-2xl bg-white shadow-sm overflow-hidden group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
              style={{ border: '1px solid hsl(220,20%,88%)' }}
            >
              {/* colored top accent bar */}
              <div className="h-1 w-full" style={{ background: `linear-gradient(90deg,${k.from},${k.to})` }} />

              {/* tinted bg wash */}
              <div className="absolute inset-0 top-1 opacity-[0.04] pointer-events-none"
                style={{ background: `radial-gradient(ellipse at top right,${k.from},transparent 70%)` }} />

              <div className="p-5">
                {/* top row: icon + badge */}
                <div className="flex items-start justify-between mb-5">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0"
                    style={{ background: `linear-gradient(135deg,${k.from},${k.to})` }}>
                    <k.icon className="w-5 h-5 text-white" />
                  </div>
                  {k.change !== null && k.change !== undefined ? (
                    <div className={`flex flex-col items-end gap-0.5`}>
                      <span className={`flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full ${
                        k.change >= 0 ? 'text-emerald-600 bg-emerald-50 ring-1 ring-emerald-100' : 'text-red-500 bg-red-50 ring-1 ring-red-100'
                      }`}>
                        {k.change >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(k.change).toFixed(1)}%
                      </span>
                      <span className="text-[10px] text-slate-400">vs last year</span>
                    </div>
                  ) : (
                    <span className="text-[10px] font-medium text-slate-400 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                      {selectedYear}
                    </span>
                  )}
                </div>

                {/* value */}
                <p className="text-[28px] font-extrabold text-slate-900 tracking-tight leading-none">
                  {k.fmt(k.value)}
                </p>

                {/* label + divider */}
                <div className="flex items-center gap-2 mt-3">
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: k.from }} />
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{k.label}</p>
                </div>

                {/* bottom progress bar — shows % of max across cards */}
                <div className="mt-4 h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: k.change !== null && k.change !== undefined
                        ? `${Math.min(100, 50 + (k.change ?? 0))}%`
                        : `${Math.min(100, Number(k.value) > 0 ? 70 : 0)}%`,
                      background: `linear-gradient(90deg,${k.from},${k.to})`
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── spending trend ── */}
        <div className="rounded-2xl border shadow-sm overflow-hidden bg-white" style={{ borderColor: 'hsl(220,20%,88%)' }}>
          {/* card header with gradient tint */}
          <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#f0f9ff 0%,#ffffff 60%)' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#0ea5e915' }}>
                  <BarChart3 className="w-[18px] h-[18px] text-sky-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">Monthly Spending Trend</p>
                  <p className="text-xs text-slate-400">Total spend across all orders</p>
                </div>
              </div>
              {/* summary pill */}
              <div className="hidden sm:flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-slate-400">Peak Month</p>
                  <p className="text-sm font-bold text-slate-800">
                    {monthly.reduce((a, b) => b.Spent > a.Spent ? b : a, monthly[0])?.name ?? '—'}
                  </p>
                </div>
                <div className="w-px h-8 bg-slate-200" />
                <div className="text-right">
                  <p className="text-xs text-slate-400">Total</p>
                  <p className="text-sm font-bold text-sky-600">₹{stats.spent.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="px-2 pb-5">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"   stopColor="#0ea5e9" stopOpacity={0.25} />
                      <stop offset="55%"  stopColor="#0ea5e9" stopOpacity={0.08} />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gSpentLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%"   stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={true} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={52}
                    tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="Spent" name="Amount Spent"
                    stroke="url(#gSpentLine)" strokeWidth={3}
                    fill="url(#gSpent)"
                    dot={false}
                    activeDot={{ r: 6, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 3 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* ── bar + donut ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── orders bar chart ── */}
          <div className="lg:col-span-3 rounded-2xl border shadow-sm overflow-hidden bg-white" style={{ borderColor: 'hsl(220,20%,88%)' }}>
            <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#faf5ff 0%,#ffffff 60%)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#8b5cf615' }}>
                    <Package className="w-[18px] h-[18px] text-violet-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Orders by Month</p>
                    <p className="text-xs text-slate-400">Monthly order volume</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Busiest Month</p>
                    <p className="text-sm font-bold text-slate-800">
                      {monthly.reduce((a, b) => b.Orders > a.Orders ? b : a, monthly[0])?.name ?? '—'}
                    </p>
                  </div>
                  <div className="w-px h-8 bg-slate-200" />
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Total</p>
                    <p className="text-sm font-bold text-violet-600">{stats.total} orders</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-2 pb-5">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="30%">
                    <defs>
                      <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#a78bfa" />
                        <stop offset="100%" stopColor="#7c3aed" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={true} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f8fafc', radius: 8 }} />
                    <Bar dataKey="Orders" fill="url(#gBar)" radius={[8, 8, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ── donut ── */}
          <div className="lg:col-span-2 rounded-2xl border shadow-sm overflow-hidden bg-white" style={{ borderColor: 'hsl(220,20%,88%)' }}>
            <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#fffbeb 0%,#ffffff 60%)' }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#f59e0b15' }}>
                  <Activity className="w-[18px] h-[18px] text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">Order Status</p>
                  <p className="text-xs text-slate-400">Distribution by status</p>
                </div>
              </div>
            </div>
            <div className="px-6 pb-6">
              {statusData.length === 0 ? (
                <div className="flex items-center justify-center h-48 text-slate-300 text-sm">No orders this year</div>
              ) : (
                <>
                  {/* donut with center label */}
                  <div className="relative h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={52} outerRadius={76}
                          paddingAngle={3} dataKey="value" stroke="#fff" strokeWidth={3}>
                          {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* center total */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-2xl font-extrabold text-slate-900 leading-none">{stats.total}</p>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Total</p>
                    </div>
                  </div>
                  {/* legend rows */}
                  <div className="space-y-2 mt-2">
                    {statusData.map(s => (
                      <div key={s.name} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                        <span className="text-xs text-slate-600 flex-1">{s.name}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div className="h-full rounded-full" style={{
                            width: `${Math.round((s.value / stats.total) * 100)}%`,
                            background: s.color
                          }} />
                        </div>
                        <span className="text-xs font-bold text-slate-700 w-6 text-right">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── category breakdown ── */}
        {catData.length > 0 && (
          <div className="rounded-2xl border shadow-sm p-6 bg-white" style={{ borderColor: 'hsl(220,20%,88%)' }}>
            <SectionTitle icon={Layers} title="Spending by Category" sub="Top categories by spend amount" color="#10b981" />
            <div className="space-y-4">
              {catData.map(cat => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                      <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">₹{cat.value.toLocaleString()}</span>
                      <span className="text-xs font-medium text-slate-400 w-8 text-right">{cat.pct}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${cat.pct}%`, background: `linear-gradient(90deg,${cat.color}99,${cat.color})` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── recent orders table ── */}
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: 'hsl(220,20%,88%)' }}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#0ea5e915' }}>
                <FileText className="w-[18px] h-[18px] text-sky-500" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Recent Orders</p>
                <p className="text-xs text-slate-400">Latest procurement activity</p>
              </div>
            </div>
            <button onClick={() => navigate('/orders')}
              className="flex items-center gap-1 text-xs font-semibold text-sky-500 hover:text-sky-600 transition-colors">
              View all <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <Package className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">No orders found for {selectedYear}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Order', 'Date', 'Items', 'Amount', 'Status'].map(h => (
                      <th key={h} className="px-6 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.slice(0, 8).map(order => (
                    <tr key={order._id}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => navigate(`/orders/${order._id}`)}>
                      <td className="px-6 py-4">
                        <span className="text-sm font-semibold text-slate-900">#{order.orderNumber}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">{order.items?.length || 0} items</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                        ₹{(order.totals?.grandTotal || order.totalAmount || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4"><StatusBadge status={order.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
