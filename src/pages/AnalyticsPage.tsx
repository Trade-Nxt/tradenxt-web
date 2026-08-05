import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3, TrendingUp, Package, DollarSign, ArrowUpRight, ArrowDownRight,
  Activity, Target, Clock, Download, ChevronRight, Layers,
  ShoppingCart, CheckCircle2, XCircle, Truck, FileText,
  IndianRupee, AlertCircle, Send, CreditCard, Wallet
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, RadialBarChart, RadialBar
} from 'recharts';
import { orderService } from '@/services/orderService';
import { invoiceService } from '@/services/invoiceService';
import api from '@/services/api';
import { predictNextMonth } from '@/utils/prediction';
import { useAuthStore } from '@/stores/authStore';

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
    <div className={`rounded-2xl bg-white border border-slate-100 shadow-md p-6 ${className}`}>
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
  const { isBranchAdmin } = useAuthStore();
  const branchAdmin = isBranchAdmin();
  const [loading, setLoading]       = useState(true);
  const [orders, setOrders]         = useState<any[]>([]);
  const [invoices, setInvoices]     = useState<any[]>([]);
  const [payments, setPayments]     = useState<any[]>([]);
  const [paymentStats, setPaymentStats] = useState<any[]>([]);
  const [selectedYear, setYear]     = useState(new Date().getFullYear());
  const [timePeriod, setTimePeriod]  = useState<string>('year');

  useEffect(() => {
    (async () => {
      try {
        const [ordersRes, invRes, pmtRes] = await Promise.allSettled([
          orderService.getOrders(),
          invoiceService.getInvoices({}),
          api.get('/payments/my-payments', { params: { limit: 100 } }),
        ]);
        if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.orders || []);
        if (invRes.status === 'fulfilled') setInvoices(invRes.value.invoices || []);
        if (pmtRes.status === 'fulfilled') { setPayments(pmtRes.value.data.data || []); setPaymentStats(pmtRes.value.data.stats || []); }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered  = useMemo(() => {
    const now = new Date();
    if (timePeriod === '1m') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= now);
    }
    if (timePeriod === '3m') {
      const start = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= now);
    }
    if (timePeriod === '6m') {
      const start = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
      return orders.filter(o => new Date(o.createdAt) >= start && new Date(o.createdAt) <= now);
    }
    // year filter
    return orders.filter(o => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === selectedYear && d <= now;
    });
  }, [orders, selectedYear, timePeriod]);
  const prevYear  = useMemo(() => orders.filter(o => new Date(o.createdAt).getFullYear() === selectedYear - 1), [orders, selectedYear]);

  const stats = useMemo(() => {
    const total      = filtered.length;
    const spent      = filtered.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0);
    const avg        = total > 0 ? spent / total : 0;
    const done       = filtered.filter(o => o.status === 'delivered' || o.status === 'completed').length;
    const rate       = total > 0 ? (done / total) * 100 : 0;
    const pTotal     = prevYear.length;
    const pSpent     = prevYear.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0);
    return {
      total, spent, avg, rate,
      orderGrowth: pTotal > 0 ? ((total - pTotal) / pTotal) * 100 : null,
      spentGrowth: pSpent > 0 ? ((spent - pSpent) / pSpent) * 100 : null,
    };
  }, [filtered, prevYear]);

  const monthly = useMemo(() => {
    const now = new Date();
    if (timePeriod === '1m' || timePeriod === '3m' || timePeriod === '6m') {
      const months = timePeriod === '1m' ? 1 : timePeriod === '3m' ? 3 : 6;
      const result: { name: string; Orders: number; Spent: number; PredictedOrders?: number; PredictedSpent?: number }[] = [];
      for (let i = months - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthName = MONTHS[d.getMonth()];
        const yr = d.getFullYear();
        const label = months > 3 ? `${monthName} ${String(yr).slice(2)}` : monthName;
        const monthOrders = filtered.filter(o => {
          const od = new Date(o.createdAt);
          return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
        });
        const orders = monthOrders.length;
        const spent = Math.round(monthOrders.reduce((s, o) => s + (o.totals?.grandTotal ?? 0), 0));
        result.push({ name: label, Orders: orders, Spent: spent });
      }
      // Prediction: connect from last real data point into the predicted month
      const prediction = predictNextMonth(result);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      // Add a bridge point on the last real month so the predicted line connects
      const lastReal = result[result.length - 1];
      if (lastReal) {
        lastReal.PredictedOrders = lastReal.Orders;
        lastReal.PredictedSpent = lastReal.Spent;
      }
      result.push({
        name: `${MONTHS[nextMonth.getMonth()]} (P)`,
        Orders: 0,
        Spent: 0,
        PredictedOrders: prediction.Orders,
        PredictedSpent: prediction.Spent,
      });
      return result;
    }
    // Year view
    const m: Record<number, { o: number; s: number }> = {};
    for (let i = 0; i < 12; i++) m[i] = { o: 0, s: 0 };
    filtered.forEach(o => { const idx = new Date(o.createdAt).getMonth(); m[idx].o++; m[idx].s += o.totals?.grandTotal ?? 0; });
    const currentMonth = now.getMonth();
    const isCurrentYear = selectedYear === now.getFullYear();
    const maxMonth = isCurrentYear ? currentMonth : 11;
    const result: { name: string; Orders: number; Spent: number; PredictedOrders?: number; PredictedSpent?: number }[] = 
      MONTHS.slice(0, maxMonth + 1).map((name, i) => ({ name, Orders: m[i].o, Spent: Math.round(m[i].s) }));
    // Predicted next month — connect from last real month
    if (isCurrentYear && currentMonth < 11) {
      const prediction = predictNextMonth(result);
      const lastReal = result[result.length - 1];
      if (lastReal) {
        lastReal.PredictedOrders = lastReal.Orders;
        lastReal.PredictedSpent = lastReal.Spent;
      }
      result.push({
        name: `${MONTHS[currentMonth + 1]} (P)`,
        Orders: 0,
        Spent: 0,
        PredictedOrders: prediction.Orders,
        PredictedSpent: prediction.Spent,
      });
    }
    return result;
  }, [filtered, selectedYear, timePeriod]);

  const statusData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => { m[o.status] = (m[o.status] || 0) + 1; });
    return Object.entries(m).map(([s, v]) => ({ name: STATUS_CONFIG[s]?.label || s, value: v, color: STATUS_CONFIG[s]?.color || '#94a3b8' }));
  }, [filtered]);

  // catData: spend by product name (category not available in list response — productId is unpopulated)
  const catData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => (o.items || []).forEach((it: any) => {
      const key = it.name || it.sku || 'Unknown';
      m[key] = (m[key] || 0) + (it.totalAmount ?? (it.quantity * (it.unitPrice || 0)));
    }));
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const tot = sorted.reduce((s, [, v]) => s + v, 0);
    return sorted.map(([name, value], i) => ({ name, value: Math.round(value), pct: tot > 0 ? Math.round((value / tot) * 100) : 0, color: PALETTE[i % PALETTE.length] }));
  }, [filtered]);

  // catCountData: items ordered by product name — for branch admins
  const catCountData = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach(o => (o.items || []).forEach((it: any) => {
      const key = it.name || it.sku || 'Unknown';
      m[key] = (m[key] || 0) + (it.quantity || 1);
    }));
    const sorted = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const tot = sorted.reduce((s, [, v]) => s + v, 0);
    return sorted.map(([name, value], i) => ({ name, value, pct: tot > 0 ? Math.round((value / tot) * 100) : 0, color: PALETTE[i % PALETTE.length] }));
  }, [filtered]);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return [currentYear, currentYear - 1, currentYear - 2, currentYear - 3];
  }, []);

  // Total items ordered
  const totalItems = useMemo(() =>
    filtered.reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0)
  , [filtered]);

  // Monthly items ordered (for branch admin trend chart)
  const monthlyItems = useMemo(() => {
    const now = new Date();
    const buildMonths = (count: number) => {
      const result: { name: string; Items: number; PredictedItems?: number }[] = [];
      for (let i = count - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = count > 3 ? `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` : MONTHS[d.getMonth()];
        const items = filtered
          .filter(o => { const od = new Date(o.createdAt); return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear(); })
          .reduce((s, o) => s + (o.items || []).reduce((ss: number, it: any) => ss + (it.quantity || 1), 0), 0);
        result.push({ name: label, Items: items });
      }
      const pred = predictNextMonth(result.map(r => ({ ...r, Orders: r.Items, Spent: 0 })));
      const last = result[result.length - 1];
      if (last) last.PredictedItems = last.Items;
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      result.push({ name: `${MONTHS[nextMonth.getMonth()]} (P)`, Items: 0, PredictedItems: pred.Orders });
      return result;
    };
    if (timePeriod === '1m') return buildMonths(1);
    if (timePeriod === '3m') return buildMonths(3);
    if (timePeriod === '6m') return buildMonths(6);
    const m: Record<number, number> = {};
    for (let i = 0; i < 12; i++) m[i] = 0;
    filtered.forEach(o => {
      const idx = new Date(o.createdAt).getMonth();
      m[idx] += (o.items || []).reduce((s: number, it: any) => s + (it.quantity || 1), 0);
    });
    const currentMonth = now.getMonth();
    const isCurrentYear = selectedYear === now.getFullYear();
    const maxMonth = isCurrentYear ? currentMonth : 11;
    const result = MONTHS.slice(0, maxMonth + 1).map((name, i) => ({ name, Items: m[i] })) as { name: string; Items: number; PredictedItems?: number }[];
    if (isCurrentYear && currentMonth < 11) {
      const pred = predictNextMonth(result.map(r => ({ ...r, Orders: r.Items, Spent: 0 })));
      const last = result[result.length - 1];
      if (last) last.PredictedItems = last.Items;
      result.push({ name: `${MONTHS[currentMonth + 1]} (P)`, Items: 0, PredictedItems: pred.Orders });
    }
    return result;
  }, [filtered, selectedYear, timePeriod]);

  // Top ordered products — name/sku are stored directly on the item in the list response
  const topProducts = useMemo(() => {
    const m: Record<string, { name: string; qty: number; spend: number }> = {};
    filtered.forEach(o => (o.items || []).forEach((it: any) => {
      const name = it.name || it.sku || 'Unknown';
      if (!m[name]) m[name] = { name, qty: 0, spend: 0 };
      m[name].qty += it.quantity || 1;
      m[name].spend += it.totalAmount ?? ((it.quantity || 1) * (it.unitPrice || 0));
    }));
    return Object.values(m).sort((a, b) => b.spend - a.spend).slice(0, 5);
  }, [filtered]);

  // Average order processing time (days)
  const avgProcessingDays = useMemo(() => {
    const delivered = filtered.filter(o => (o.status === 'delivered' || o.status === 'completed') && o.updatedAt);
    if (delivered.length === 0) return 0;
    const totalDays = delivered.reduce((sum, o) => {
      const created = new Date(o.createdAt).getTime();
      const updated = new Date(o.updatedAt).getTime();
      return sum + (updated - created) / (1000 * 60 * 60 * 24);
    }, 0);
    return Math.round(totalDays / delivered.length);
  }, [filtered]);

  // ── Invoice analytics ──
  const invStats = useMemo(() => {
    const total      = invoices.length;
    const totalAmt   = invoices.reduce((s, i) => s + (i.amount || 0), 0);
    const paidAmt    = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
    const overdueAmt = invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + (i.amount || 0), 0);
    const pendingAmt = invoices.filter(i => ['sent','pending'].includes(i.status)).reduce((s, i) => s + (i.amount || 0), 0);
    const paidCount  = invoices.filter(i => i.status === 'paid').length;
    const overdueCount = invoices.filter(i => i.status === 'overdue').length;
    const paidPct    = totalAmt > 0 ? Math.round((paidAmt / totalAmt) * 100) : 0;
    return { total, totalAmt, paidAmt, overdueAmt, pendingAmt, paidCount, overdueCount, paidPct };
  }, [invoices]);

  const invStatusData = useMemo(() => {
    const m: Record<string, number> = {};
    invoices.forEach(i => { m[i.status] = (m[i.status] || 0) + 1; });
    const colors: Record<string, string> = { paid: '#10b981', sent: '#3b82f6', overdue: '#ef4444', pending: '#f59e0b', cancelled: '#94a3b8' };
    return Object.entries(m).map(([s, v]) => ({ name: s.charAt(0).toUpperCase() + s.slice(1), value: v, color: colors[s] || '#94a3b8' }));
  }, [invoices]);

  const invMonthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const mo = invoices.filter(inv => {
        const od = new Date(inv.invoiceDate);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      });
      return {
        name: MONTHS[d.getMonth()],
        Billed: Math.round(mo.reduce((s, inv) => s + (inv.amount || 0), 0)),
        Paid:   Math.round(mo.filter(inv => inv.status === 'paid').reduce((s, inv) => s + (inv.amount || 0), 0)),
      };
    });
  }, [invoices]);

  // ── Payment analytics ──
  const getStat = (s: string) => paymentStats.find((x: any) => x._id === s) || { total: 0, count: 0 };
  const pmtTotalPaid = getStat('paid').total;
  const pmtTotalDue  = getStat('pending').total + getStat('invoiced').total + getStat('overdue').total;
  const pmtOverdue   = getStat('overdue').total;
  const pmtGrand     = pmtTotalPaid + pmtTotalDue;
  const pmtPaidPct   = pmtGrand > 0 ? Math.round((pmtTotalPaid / pmtGrand) * 100) : 0;

  const pmtMonthly = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const mo = payments.filter(p => {
        const od = new Date(p.createdAt || p.dueDate);
        return od.getMonth() === d.getMonth() && od.getFullYear() === d.getFullYear();
      });
      return {
        name: MONTHS[d.getMonth()],
        Paid:        Math.round(mo.filter(p => p.status === 'paid').reduce((s, p) => s + (p.totalDue || 0), 0)),
        Outstanding: Math.round(mo.filter(p => p.status !== 'paid').reduce((s, p) => s + (p.totalDue || 0), 0)),
        Count: mo.length,
      };
    });
  }, [payments]);

  const handleExport = () => {
    const periodLabel = timePeriod === '1m' ? 'Last 30 days' : timePeriod === '3m' ? 'Last 3 months' : timePeriod === '6m' ? 'Last 6 months' : String(selectedYear);
    const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

    const kpiRows = (branchAdmin ? [
      { label: 'Total Orders', value: String(stats.total), color: '#0ea5e9' },
      { label: 'Total Items Ordered', value: String(totalItems), color: '#10b981' },
      { label: 'Avg Processing Time', value: `${avgProcessingDays}d`, color: '#f59e0b' },
      { label: 'Completion Rate', value: `${stats.rate.toFixed(1)}%`, color: '#8b5cf6' },
    ] : [
      { label: 'Total Orders', value: String(stats.total), color: '#0ea5e9' },
      { label: 'Total Spent', value: fmt(stats.spent), color: '#10b981' },
      { label: 'Avg Order Value', value: fmt(Math.round(stats.avg)), color: '#f59e0b' },
      { label: 'Completion Rate', value: `${stats.rate.toFixed(1)}%`, color: '#8b5cf6' },
    ]).map(k => `<div style="background:${k.color}10;border:1px solid ${k.color}30;border-radius:12px;padding:18px">
      <p style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.08em;color:#6b7280">${k.label}</p>
      <p style="font-size:22px;font-weight:800;color:${k.color};margin-top:4px">${k.value}</p>
    </div>`).join('');

    const trendData = branchAdmin ? monthlyItems : monthly;
    const trendMax = branchAdmin
      ? Math.max(...trendData.map((d: any) => d.Items || 0), 1)
      : Math.max(...trendData.map((d: any) => d.Spent || 0), 1);
    const trendH = 160;
    const trendBars = trendData.map((d: any) => {
      const val = branchAdmin ? (d.Items || 0) : (d.Spent || 0);
      const predVal = branchAdmin ? (d.PredictedItems || 0) : (d.PredictedSpent || 0);
      const h = Math.round((val / trendMax) * trendH);
      const ph = Math.round((predVal / trendMax) * trendH);
      const isPred = val === 0 && predVal > 0;
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;flex:1">
        <span style="font-size:8px;color:#6b7280">${isPred ? (branchAdmin ? predVal : fmt(predVal)) : (branchAdmin ? (val || '') : (val ? fmt(val) : ''))}</span>
        <div style="width:100%;border-radius:3px 3px 0 0;height:${isPred ? ph : h}px;background:${isPred ? '#a78bfa' : (branchAdmin ? '#10b981' : '#0ea5e9')};opacity:${isPred ? 0.6 : 0.85}"></div>
        <span style="font-size:8px;color:#9ca3af;white-space:nowrap">${d.name}</span>
      </div>`;
    }).join('');

    const ordersMax = Math.max(...monthly.map((d: any) => d.Orders || 0), 1);
    const ordersBars = monthly.map((d: any) => {
      const h = Math.round(((d.Orders || 0) / ordersMax) * trendH);
      const ph = Math.round(((d.PredictedOrders || 0) / ordersMax) * trendH);
      const isPred = (d.Orders || 0) === 0 && (d.PredictedOrders || 0) > 0;
      return `<div style="display:flex;flex-direction:column;align-items:center;gap:3px;flex:1">
        <span style="font-size:8px;color:#6b7280">${isPred ? (d.PredictedOrders || '') : (d.Orders || '')}</span>
        <div style="width:100%;border-radius:3px 3px 0 0;height:${isPred ? ph : h}px;background:${isPred ? '#c4b5fd' : '#8b5cf6'};opacity:${isPred ? 0.6 : 0.9}"></div>
        <span style="font-size:8px;color:#9ca3af;white-space:nowrap">${d.name}</span>
      </div>`;
    }).join('');

    const totalStatus = statusData.reduce((s: number, d: any) => s + d.value, 0);
    const statusRows = statusData.map((s: any) => {
      const pct = totalStatus ? Math.round((s.value / totalStatus) * 100) : 0;
      return `<tr>
        <td style="padding:8px 12px"><div style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:${s.color};display:inline-block"></span><span style="font-size:13px;color:#374151">${s.name}</span></div></td>
        <td style="padding:8px 12px;text-align:right;font-weight:600">${s.value}</td>
        <td style="padding:8px 12px;text-align:right">
          <div style="display:flex;align-items:center;justify-content:flex-end;gap:6px">
            <div style="width:72px;background:#f3f4f6;border-radius:9999px;height:6px;overflow:hidden"><div style="height:6px;border-radius:9999px;background:${s.color};width:${pct}%"></div></div>
            <span style="font-size:11px;color:#9ca3af">${pct}%</span>
          </div>
        </td>
      </tr>`;
    }).join('');

    const displayCatData = branchAdmin ? catCountData : catData;
    const catRows = displayCatData.map((c: any) => `<tr style="border-bottom:1px solid #f9fafb">
      <td style="padding:8px 12px"><div style="display:flex;align-items:center;gap:8px"><span style="width:10px;height:10px;border-radius:50%;background:${c.color};display:inline-block"></span><span style="font-size:13px;color:#374151">${c.name}</span></div></td>
      <td style="padding:8px 12px;text-align:right;font-weight:600">${branchAdmin ? `${c.value} items` : fmt(c.value)}</td>
      <td style="padding:8px 12px;text-align:right">
        <div style="display:flex;align-items:center;justify-content:flex-end;gap:6px">
          <div style="width:72px;background:#f3f4f6;border-radius:9999px;height:6px;overflow:hidden"><div style="height:6px;border-radius:9999px;background:${c.color};width:${c.pct}%"></div></div>
          <span style="font-size:11px;color:#9ca3af">${c.pct}%</span>
        </div>
      </td>
    </tr>`).join('');

    const sortedProducts = [...topProducts].sort((a, b) => branchAdmin ? b.qty - a.qty : b.spend - a.spend);
    const productRows = sortedProducts.map((p, i) => `<tr style="border-bottom:1px solid #f9fafb">
      <td style="padding:10px 12px"><div style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#06b6d4,#2563eb);display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700">${i + 1}</div></td>
      <td style="padding:10px 12px;font-weight:600;color:#111827">${p.name}</td>
      <td style="padding:10px 12px;text-align:right;color:#374151">${p.qty} units</td>
      ${!branchAdmin ? `<td style="padding:10px 12px;text-align:right;font-weight:700;color:#0ea5e9">${fmt(p.spend)}</td>` : ''}
    </tr>`).join('');

    const delivered = filtered.filter((o: any) => o.status === 'delivered' || o.status === 'completed').length;
    const inProgress = filtered.filter((o: any) => ['pending','pending_approval','approved','processing','shipped'].includes(o.status)).length;
    const cancelled = filtered.filter((o: any) => ['cancelled','rejected'].includes(o.status)).length;
    const uniqueProducts = new Set(filtered.flatMap((o: any) => (o.items || []).map((it: any) => it.name || it.productId?.name))).size;
    const totalLineItems = filtered.reduce((s: number, o: any) => s + (o.items?.length || 0), 0);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Analytics &amp; Insights — TradeNXT</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8fafc; color: #111827; padding: 32px; }
    .card { background: #fff; border: 1px solid #f1f5f9; border-radius: 14px; padding: 24px; margin-bottom: 20px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
    .section-title { font-size: 14px; font-weight: 700; color: #1e293b; margin-bottom: 16px; }
    .section-sub { font-size: 11px; color: #94a3b8; margin-top: 1px; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    thead tr { background: #f9fafb; }
    th { padding: 10px 12px; text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af; }
    th.right { text-align: right; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px">
    <div>
      <h1 style="font-size:22px;font-weight:800;color:#0f172a">Analytics &amp; Insights</h1>
      <p style="font-size:13px;color:#64748b;margin-top:2px">Procurement performance overview · ${periodLabel}</p>
    </div>
    <div style="text-align:right;font-size:12px;color:#94a3b8">
      <div>Exported ${new Date().toLocaleString('en-IN')}</div>
    </div>
  </div>

  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:20px">${kpiRows}</div>

  <div class="card">
    <div class="section-title">${branchAdmin ? 'Order Volume Trend' : 'Monthly Spending Trend'}</div>
    <div class="section-sub">${branchAdmin ? 'Items ordered per month' : 'Total spend across all orders'} · dashed = predicted</div>
    <div style="display:flex;align-items:flex-end;gap:2px;height:${trendH + 36}px;padding-bottom:20px;border-bottom:1px solid #f3f4f6;overflow-x:auto">${trendBars}</div>
  </div>

  <div class="card">
    <div class="section-title">Orders by Month</div>
    <div class="section-sub">Monthly order volume · dashed = predicted</div>
    <div style="display:flex;align-items:flex-end;gap:2px;height:${trendH + 36}px;padding-bottom:20px;border-bottom:1px solid #f3f4f6;overflow-x:auto">${ordersBars}</div>
  </div>

  ${statusData.length ? `<div class="card">
    <div class="section-title">Order Status Distribution</div>
    <table><tbody>${statusRows}</tbody></table>
  </div>` : ''}

  ${displayCatData.length ? `<div class="card">
    <div class="section-title">${branchAdmin ? 'Top Products by Volume' : 'Top Products by Spend'}</div>
    <table><tbody>${catRows}</tbody></table>
  </div>` : ''}

  ${sortedProducts.length ? `<div class="card" style="padding:0;overflow:hidden">
    <div style="padding:16px 20px;border-bottom:1px solid #f1f5f9">
      <div class="section-title" style="margin-bottom:0">Top Ordered Products</div>
    </div>
    <table>
      <thead><tr>
        <th>#</th><th>Product</th><th class="right">Qty</th>${!branchAdmin ? '<th class="right">Spend</th>' : ''}
      </tr></thead>
      <tbody>${productRows}</tbody>
    </table>
  </div>` : ''}

  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
    <div class="card">
      <div class="section-title">Fulfillment Summary</div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        <div style="background:#ecfdf5;border-radius:10px;padding:14px;text-align:center">
          <p style="font-size:22px;font-weight:800;color:#059669">${delivered}</p>
          <p style="font-size:10px;color:#6b7280;margin-top:2px">Delivered</p>
        </div>
        <div style="background:#fffbeb;border-radius:10px;padding:14px;text-align:center">
          <p style="font-size:22px;font-weight:800;color:#d97706">${inProgress}</p>
          <p style="font-size:10px;color:#6b7280;margin-top:2px">In Progress</p>
        </div>
        <div style="background:#fef2f2;border-radius:10px;padding:14px;text-align:center">
          <p style="font-size:22px;font-weight:800;color:#dc2626">${cancelled}</p>
          <p style="font-size:10px;color:#6b7280;margin-top:2px">Cancelled</p>
        </div>
      </div>
      <div style="margin-top:12px;padding:12px;background:#f8fafc;border-radius:10px;display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:12px;color:#64748b">Fulfillment Rate</span>
        <span style="font-size:18px;font-weight:800;color:${stats.rate >= 75 ? '#10b981' : stats.rate >= 50 ? '#f59e0b' : '#ef4444'}">${stats.rate.toFixed(1)}%</span>
      </div>
    </div>
    <div class="card">
      <div class="section-title">Key Insights</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="background:#eff6ff;border-radius:10px;padding:12px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;color:#64748b">Avg Processing Time</span>
          <span style="font-size:18px;font-weight:800;color:#0ea5e9">${avgProcessingDays} days</span>
        </div>
        ${branchAdmin
          ? `<div style="background:#ecfdf5;border-radius:10px;padding:12px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:12px;color:#64748b">Unique Products Ordered</span><span style="font-size:18px;font-weight:800;color:#10b981">${uniqueProducts}</span></div>`
          : `<div style="background:#ecfdf5;border-radius:10px;padding:12px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:12px;color:#64748b">Average Order Value</span><span style="font-size:18px;font-weight:800;color:#10b981">${fmt(Math.round(stats.avg))}</span></div>`
        }
        <div style="background:#f5f3ff;border-radius:10px;padding:12px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:12px;color:#64748b">Total Line Items Processed</span>
          <span style="font-size:18px;font-weight:800;color:#8b5cf6">${totalLineItems}</span>
        </div>
      </div>
    </div>
  </div>

</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${periodLabel.replace(/\s+/g, '-')}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ── loading ── */
  if (loading) return (
    <div className="flex items-center justify-center py-40">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading analytics…</p>
        </div>
      </div>
  );

  const kpis = branchAdmin ? [
    { label: 'Total Orders',      value: stats.total,        fmt: (v: any) => v,                         icon: ShoppingCart, change: stats.orderGrowth, from: '#0ea5e9', to: '#0284c7' },
    { label: 'Total Items Ordered', value: totalItems,       fmt: (v: any) => v,                         icon: Package,      change: null,              from: '#10b981', to: '#059669' },
    { label: 'Avg Processing Time', value: avgProcessingDays, fmt: (v: any) => `${v}d`,                  icon: Clock,        change: null,              from: '#f59e0b', to: '#d97706' },
    { label: 'Completion Rate',   value: stats.rate,         fmt: (v: any) => `${Number(v).toFixed(1)}%`, icon: Target,      change: null,              from: '#8b5cf6', to: '#7c3aed' },
  ] : [
    { label: 'Total Orders',     value: stats.total,                              fmt: (v: any) => v,                                    icon: ShoppingCart, change: stats.orderGrowth, from: '#0ea5e9', to: '#0284c7' },
    { label: 'Total Spent',      value: stats.spent,                              fmt: (v: any) => `₹${Number(v).toLocaleString()}`,      icon: IndianRupee,   change: stats.spentGrowth, from: '#10b981', to: '#059669' },
    { label: 'Avg Order Value',  value: Math.round(stats.avg),                    fmt: (v: any) => `₹${Number(v).toLocaleString()}`,      icon: TrendingUp,   change: null,              from: '#f59e0b', to: '#d97706' },
    { label: 'Completion Rate',  value: stats.rate,                               fmt: (v: any) => `${Number(v).toFixed(1)}%`,            icon: Target,       change: null,              from: '#8b5cf6', to: '#7c3aed' },
  ];

  return (
    <div className="space-y-5">
      {/* ── page header ── */}
      <div>
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Analytics & Insights</h1>
              <p className="text-sm text-slate-500 mt-0.5">Procurement performance overview · {timePeriod === '1m' ? 'Last 30 days' : timePeriod === '3m' ? 'Last 3 months' : timePeriod === '6m' ? 'Last 6 months' : selectedYear}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Time period buttons */}
              <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                {[
                  { key: '1m', label: '1M' },
                  { key: '3m', label: '3M' },
                  { key: '6m', label: '6M' },
                  { key: 'year', label: 'Year' },
                ].map(p => (
                  <button
                    key={p.key}
                    onClick={() => setTimePeriod(p.key)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                      timePeriod === p.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              {/* Year selector - only shown when 'year' period is active */}
              {timePeriod === 'year' && (
                <select
                  value={selectedYear}
                  onChange={e => setYear(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white text-slate-700 text-sm py-2 px-3 pr-8 outline-none focus:ring-0 focus:outline-none cursor-pointer shadow-sm appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_8px_center] bg-no-repeat"
                >
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              )}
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

      <div className="space-y-5">

        {/* ── KPI cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {kpis.map((k, idx) => (
            <div
              key={k.label}
              className="relative rounded-2xl bg-white shadow-sm overflow-hidden group hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-in-up"
              style={{ border: '1px solid hsl(220,20%,88%)', animationDelay: `${idx * 100}ms`, animationFillMode: 'both' }}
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

        {/* ── spending trend / order volume trend ── */}
        {branchAdmin ? (
          <div className="rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
            <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#f0fdf4 0%,#ffffff 60%)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#10b98115' }}>
                    <TrendingUp className="w-[18px] h-[18px] text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Order Volume Trend</p>
                    <p className="text-xs text-slate-400">Items ordered per month · <span className="text-violet-500 font-medium">includes prediction</span></p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Peak Month</p>
                    <p className="text-sm font-bold text-slate-800">
                      {monthlyItems.reduce((a, b) => b.Items > a.Items ? b : a, monthlyItems[0])?.name ?? '—'}
                    </p>
                  </div>
                  <div className="w-px h-8 bg-slate-200" />
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Total Items</p>
                    <p className="text-sm font-bold text-emerald-600">{totalItems.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-2 pb-5">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={monthlyItems} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gItems" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="55%"  stopColor="#10b981" stopOpacity={0.08} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gItemsLine" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%"   stopColor="#34d399" />
                        <stop offset="100%" stopColor="#059669" />
                      </linearGradient>
                      <linearGradient id="gItemsPred" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#a78bfa" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="Items" name="Items Ordered"
                      stroke="url(#gItemsLine)" strokeWidth={3} fill="url(#gItems)"
                      dot={false} activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
                    <Area type="monotone" dataKey="PredictedItems" name="Predicted Items"
                      stroke="#a78bfa" strokeWidth={2.5} strokeDasharray="6 4" fill="url(#gItemsPred)"
                      dot={{ r: 5, fill: '#a78bfa', stroke: '#fff', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#a78bfa', stroke: '#fff', strokeWidth: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white" >
            <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#f0f9ff 0%,#ffffff 60%)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#0ea5e915' }}>
                    <BarChart3 className="w-[18px] h-[18px] text-sky-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Monthly Spending Trend</p>
                    <p className="text-xs text-slate-400">Total spend across all orders · <span className="text-violet-500 font-medium">includes prediction</span></p>
                  </div>
                </div>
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
                      <linearGradient id="gPredicted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#a78bfa" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={true} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={52}
                      tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="Spent" name="Amount Spent"
                      stroke="url(#gSpentLine)" strokeWidth={3} fill="url(#gSpent)"
                      dot={false} activeDot={{ r: 6, fill: '#0ea5e9', stroke: '#fff', strokeWidth: 3 }} />
                    <Area type="monotone" dataKey="PredictedSpent" name="Predicted Spend"
                      stroke="#a78bfa" strokeWidth={2.5} strokeDasharray="6 4" fill="url(#gPredicted)"
                      dot={{ r: 5, fill: '#a78bfa', stroke: '#fff', strokeWidth: 2 }}
                      activeDot={{ r: 6, fill: '#a78bfa', stroke: '#fff', strokeWidth: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* ── bar + donut ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── orders bar chart ── */}
          <div className="lg:col-span-3 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white" >
            <div className="px-6 pt-6 pb-4" style={{ background: 'linear-gradient(135deg,#faf5ff 0%,#ffffff 60%)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#8b5cf615' }}>
                    <Package className="w-[18px] h-[18px] text-violet-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Orders by Month</p>
                    <p className="text-xs text-slate-400">Monthly order volume · <span className="text-violet-500 font-medium">includes prediction</span></p>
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
                      <linearGradient id="gBarPredicted" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#e9d5ff" />
                        <stop offset="100%" stopColor="#c4b5fd" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={true} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f8fafc', radius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Bar dataKey="Orders" name="Orders" fill="url(#gBar)" radius={[8, 8, 0, 0]} maxBarSize={36} />
                    <Bar dataKey="PredictedOrders" name="Predicted" fill="url(#gBarPredicted)" radius={[8, 8, 0, 0]} maxBarSize={36} opacity={0.8} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* ── donut ── */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white" >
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

        {/* ── INVOICE ANALYTICS ── */}
        <div className="pt-4 space-y-5">

          {/* Section header */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Invoice Analytics</h2>
                <p className="text-xs text-slate-400">Billing performance · collection health · aging</p>
              </div>
            </div>
            <div className="flex-1 h-px bg-gradient-to-r from-slate-200 to-transparent" />
          </div>

          {/* Invoice KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Invoices', value: String(invStats.total),                              icon: FileText,     from: '#6366f1', to: '#4f46e5', sub: invStats.paidCount + ' paid · ' + invStats.overdueCount + ' overdue',                               urgent: false },
              { label: 'Total Billed',   value: '₹' + invStats.totalAmt.toLocaleString('en-IN'),    icon: IndianRupee,  from: '#0ea5e9', to: '#0284c7', sub: 'Cumulative amount',                                                                             urgent: false },
              { label: 'Amount Paid',    value: '₹' + invStats.paidAmt.toLocaleString('en-IN'),     icon: CheckCircle2, from: '#10b981', to: '#059669', sub: invStats.paidPct + '% collection rate',                                                            urgent: false },
              { label: 'Outstanding',    value: '₹' + invStats.pendingAmt.toLocaleString('en-IN'),  icon: Send,         from: '#f59e0b', to: '#d97706', sub: 'Sent / pending',                                                                                  urgent: false },
              { label: 'Overdue',        value: '₹' + invStats.overdueAmt.toLocaleString('en-IN'),  icon: AlertCircle,  from: '#ef4444', to: '#dc2626', sub: invStats.overdueCount + ' invoice' + (invStats.overdueCount !== 1 ? 's' : ''),                     urgent: invStats.overdueAmt > 0 },
            ].map(k => (
              <div key={k.label} className="relative rounded-2xl bg-white shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                style={{ border: k.urgent ? '1px solid #fecaca' : '1px solid hsl(220,20%,88%)' }}>
                <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,' + k.from + ',' + k.to + ')' }} />
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg,' + k.from + ',' + k.to + ')' }}>
                      <k.icon className="w-4 h-4 text-white" />
                    </div>
                    {k.urgent && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100">Urgent</span>}
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 leading-none">{k.value}</p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-2">{k.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Collection Health bar */}
        <div className="rounded-2xl bg-white border border-slate-100 shadow-md p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">Collection Health</p>
              <p className="text-xs text-slate-400">Paid vs outstanding vs overdue breakdown</p>
            </div>
            <span className="text-2xl font-extrabold" style={{ color: invStats.paidPct >= 75 ? '#10b981' : invStats.paidPct >= 50 ? '#f59e0b' : '#ef4444' }}>
              {invStats.paidPct}%
            </span>
          </div>
          <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: invStats.totalAmt > 0 ? (invStats.paidAmt / invStats.totalAmt * 100) + '%' : '0%' }} />
            <div className="h-full bg-amber-400 transition-all duration-700" style={{ width: invStats.totalAmt > 0 ? (invStats.pendingAmt / invStats.totalAmt * 100) + '%' : '0%' }} />
            <div className="h-full bg-red-500 transition-all duration-700" style={{ width: invStats.totalAmt > 0 ? (invStats.overdueAmt / invStats.totalAmt * 100) + '%' : '0%' }} />
          </div>
          <div className="flex items-center gap-6 mt-3">
            {[
              { label: 'Paid',        color: '#10b981', amt: invStats.paidAmt },
              { label: 'Outstanding', color: '#f59e0b', amt: invStats.pendingAmt },
              { label: 'Overdue',     color: '#ef4444', amt: invStats.overdueAmt },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                <span className="text-xs text-slate-500">{s.label}</span>
                <span className="text-xs font-bold text-slate-800">₹{s.amt.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Billed vs Paid + Invoice Status donut */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

          {/* Billed vs Paid area chart */}
          <div className="lg:col-span-3 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
            <div className="px-6 pt-5 pb-4" style={{ background: 'linear-gradient(135deg,#f5f3ff 0%,#ffffff 60%)' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#6366f115' }}>
                    <BarChart3 className="w-[18px] h-[18px] text-indigo-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Monthly Billed vs Paid</p>
                    <p className="text-xs text-slate-400">Invoice amounts over last 6 months</p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">6-Month Billed</p>
                    <p className="text-sm font-bold text-indigo-600">₹{invMonthly.reduce((s, m) => s + m.Billed, 0).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="w-px h-8 bg-slate-200" />
                  <div className="text-right">
                    <p className="text-xs text-slate-400">6-Month Collected</p>
                    <p className="text-sm font-bold text-emerald-600">₹{invMonthly.reduce((s, m) => s + m.Paid, 0).toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-2 pb-5">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={invMonthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gInvBilled" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gInvPaid" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={56}
                      tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    <Area type="monotone" dataKey="Billed" name="Amount Billed"
                      stroke="#6366f1" strokeWidth={2.5} fill="url(#gInvBilled)"
                      dot={false} activeDot={{ r: 6, fill: '#6366f1', stroke: '#fff', strokeWidth: 3 }} />
                    <Area type="monotone" dataKey="Paid" name="Amount Paid"
                      stroke="#10b981" strokeWidth={2.5} fill="url(#gInvPaid)"
                      dot={false} activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Invoice status donut */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
            <div className="px-6 pt-5 pb-4" style={{ background: 'linear-gradient(135deg,#fef3c7 0%,#ffffff 60%)' }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#f59e0b15' }}>
                  <FileText className="w-[18px] h-[18px] text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">Invoice Status</p>
                  <p className="text-xs text-slate-400">Distribution by status</p>
                </div>
              </div>
            </div>
            <div className="px-6 pb-6">
              {invStatusData.length === 0 ? (
                <div className="flex items-center justify-center h-48 text-slate-300 text-sm">No invoices yet</div>
              ) : (
                <>
                  <div className="relative h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={invStatusData} cx="50%" cy="50%" innerRadius={52} outerRadius={76}
                          paddingAngle={3} dataKey="value" stroke="#fff" strokeWidth={3}>
                          {invStatusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <p className="text-2xl font-extrabold text-slate-900 leading-none">{invStats.total}</p>
                      <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Total</p>
                    </div>
                  </div>
                  <div className="space-y-2 mt-2">
                    {invStatusData.map(s => (
                      <div key={s.name} className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                        <span className="text-xs text-slate-600 flex-1">{s.name}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: (invStats.total > 0 ? Math.round(s.value / invStats.total * 100) : 0) + '%', background: s.color }} />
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

        {/* Overdue Aging + Recent Invoices */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          {/* Overdue aging buckets */}
          <div className="rounded-2xl border border-slate-100 shadow-md bg-white p-6">
            <SectionTitle icon={AlertCircle} title="Overdue Aging" sub="Days past due breakdown" color="#ef4444" />
            {(() => {
              const overdueInvoices = invoices.filter(i => i.status === 'overdue');
              if (overdueInvoices.length === 0) return (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                  </div>
                  <p className="text-sm font-semibold text-slate-700">No overdue invoices</p>
                  <p className="text-xs text-slate-400 mt-1">All invoices are within payment terms</p>
                </div>
              );
              const buckets = [
                { label: '1–15 days',  min: 1,  max: 15,       color: '#f59e0b' },
                { label: '16–30 days', min: 16, max: 30,       color: '#f97316' },
                { label: '31–60 days', min: 31, max: 60,       color: '#ef4444' },
                { label: '60+ days',   min: 61, max: Infinity,  color: '#991b1b' },
              ].map(b => {
                const items = overdueInvoices.filter(i => {
                  const d = Math.floor((Date.now() - new Date(i.dueDate).getTime()) / 86400000);
                  return d >= b.min && d <= b.max;
                });
                return { ...b, count: items.length, amt: items.reduce((s, i) => s + (i.amount || 0), 0) };
              }).filter(b => b.count > 0);
              const maxAmt = Math.max(...buckets.map(b => b.amt), 1);
              return (
                <div className="space-y-4">
                  {buckets.map(b => (
                    <div key={b.label}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: b.color }} />
                          <span className="text-sm font-medium text-slate-700">{b.label}</span>
                          <span className="text-xs text-slate-400">{b.count} invoice{b.count !== 1 ? 's' : ''}</span>
                        </div>
                        <span className="text-sm font-bold text-slate-900">₹{b.amt.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: (b.amt / maxAmt * 100) + '%', background: b.color }} />
                      </div>
                    </div>
                  ))}
                  <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-red-700">Total Overdue</span>
                    <span className="text-lg font-extrabold text-red-700">₹{invStats.overdueAmt.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Recent invoices mini-table */}
          <div className="rounded-2xl border border-slate-100 shadow-md bg-white overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b border-slate-100">
              <SectionTitle icon={FileText} title="Recent Invoices" sub="Latest 5 invoices" color="#6366f1" />
            </div>
            {invoices.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-slate-300 text-sm">No invoices yet</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {[...invoices]
                  .sort((a, b) => new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime())
                  .slice(0, 5)
                  .map(inv => {
                    const colors: Record<string, string> = { paid: '#10b981', sent: '#3b82f6', overdue: '#ef4444', pending: '#f59e0b', cancelled: '#94a3b8' };
                    const color = colors[inv.status] || '#94a3b8';
                    const daysDiff = Math.floor((Date.now() - new Date(inv.dueDate).getTime()) / 86400000);
                    return (
                      <div key={inv._id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors cursor-pointer"
                        onClick={() => navigate('/invoices/' + inv._id)}>
                        <div className="w-1.5 h-10 rounded-full flex-shrink-0" style={{ background: color }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">{inv.invoiceNumber}</p>
                          <p className="text-[10px] text-slate-400">
                            {new Date(inv.invoiceDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-bold text-slate-900">₹{(inv.amount || 0).toLocaleString('en-IN')}</p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: color + '15', color }}>
                            {inv.status === 'overdue' && daysDiff > 0 ? daysDiff + 'd overdue' : inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* ── PAYMENT ANALYTICS ── */}
        <div className="pt-4 space-y-5">

          {/* Section header */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Payment Analytics</h2>
                <p className="text-xs text-slate-400">Payment cycles · outstanding · overdue tracking</p>
              </div>
            </div>
            <div className="flex-1 h-px bg-gradient-to-r from-slate-200 to-transparent" />
          </div>

          {/* Payment KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Payments',  value: String(payments.length),                          icon: CreditCard,   from: '#6366f1', to: '#4f46e5', sub: getStat('paid').count + ' paid · ' + (getStat('pending').count + getStat('invoiced').count) + ' pending', urgent: false },
              { label: 'Total Paid',      value: '₹' + pmtTotalPaid.toLocaleString('en-IN'),        icon: CheckCircle2, from: '#10b981', to: '#059669', sub: pmtPaidPct + '% of total value',                                                                    urgent: false },
              { label: 'Outstanding',     value: '₹' + pmtTotalDue.toLocaleString('en-IN'),         icon: Clock,        from: '#f59e0b', to: '#d97706', sub: (getStat('pending').count + getStat('invoiced').count) + ' payment cycles',                          urgent: false },
              { label: 'Overdue',         value: '₹' + pmtOverdue.toLocaleString('en-IN'),           icon: AlertCircle,  from: '#ef4444', to: '#dc2626', sub: getStat('overdue').count + ' overdue cycle' + (getStat('overdue').count !== 1 ? 's' : ''),          urgent: pmtOverdue > 0 },
              { label: 'Awaiting',        value: '₹' + (getStat('invoiced').total).toLocaleString('en-IN'), icon: Send,    from: '#0ea5e9', to: '#0284c7', sub: getStat('invoiced').count + ' invoiced',                                                          urgent: false },
            ].map(k => (
              <div key={k.label} className="relative rounded-2xl bg-white shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                style={{ border: k.urgent ? '1px solid #fecaca' : '1px solid hsl(220,20%,88%)' }}>
                <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,' + k.from + ',' + k.to + ')' }} />
                <div className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg,' + k.from + ',' + k.to + ')' }}>
                      <k.icon className="w-4 h-4 text-white" />
                    </div>
                    {k.urgent && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100">Urgent</span>}
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 leading-none">{k.value}</p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-2">{k.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{k.sub}</p>
                </div>
              </div>
            ))}
          </div>

        </div>

          {/* Payment Paid vs Outstanding chart + status donut */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

            {/* Paid vs Outstanding area chart */}
            <div className="lg:col-span-3 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
              <div className="px-6 pt-5 pb-4" style={{ background: 'linear-gradient(135deg,#ecfdf5 0%,#ffffff 60%)' }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#10b98115' }}>
                      <BarChart3 className="w-[18px] h-[18px] text-emerald-500" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Monthly Paid vs Outstanding</p>
                      <p className="text-xs text-slate-400">Payment cycle amounts over last 6 months</p>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">6-Month Paid</p>
                      <p className="text-sm font-bold text-emerald-600">₹{pmtMonthly.reduce((s, m) => s + m.Paid, 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div className="w-px h-8 bg-slate-200" />
                    <div className="text-right">
                      <p className="text-xs text-slate-400">6-Month Outstanding</p>
                      <p className="text-sm font-bold text-amber-600">₹{pmtMonthly.reduce((s, m) => s + m.Outstanding, 0).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-2 pb-5">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={pmtMonthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gPmtPaid" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="gPmtOut" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} dy={6} />
                      <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={56}
                        tickFormatter={v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                      <Tooltip content={<ChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Area type="monotone" dataKey="Paid" name="Amount Paid"
                        stroke="#10b981" strokeWidth={2.5} fill="url(#gPmtPaid)"
                        dot={false} activeDot={{ r: 6, fill: '#10b981', stroke: '#fff', strokeWidth: 3 }} />
                      <Area type="monotone" dataKey="Outstanding" name="Outstanding"
                        stroke="#f59e0b" strokeWidth={2.5} fill="url(#gPmtOut)"
                        dot={false} activeDot={{ r: 6, fill: '#f59e0b', stroke: '#fff', strokeWidth: 3 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Payment status donut */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
              <div className="px-6 pt-5 pb-4" style={{ background: 'linear-gradient(135deg,#f0fdf4 0%,#ffffff 60%)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: '#10b98115' }}>
                    <CreditCard className="w-[18px] h-[18px] text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Payment Status</p>
                    <p className="text-xs text-slate-400">Distribution by status</p>
                  </div>
                </div>
              </div>
              <div className="px-6 pb-6">
                {(() => {
                  const pmtStatusData = [
                    { name: 'Paid',     value: getStat('paid').count,     color: '#10b981' },
                    { name: 'Invoiced', value: getStat('invoiced').count, color: '#3b82f6' },
                    { name: 'Pending',  value: getStat('pending').count,  color: '#f59e0b' },
                    { name: 'Overdue',  value: getStat('overdue').count,  color: '#ef4444' },
                  ].filter(s => s.value > 0);
                  const total = pmtStatusData.reduce((s, d) => s + d.value, 0);
                  if (pmtStatusData.length === 0) return (
                    <div className="flex items-center justify-center h-48 text-slate-300 text-sm">No payments yet</div>
                  );
                  return (
                    <>
                      <div className="relative h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={pmtStatusData} cx="50%" cy="50%" innerRadius={52} outerRadius={76}
                              paddingAngle={3} dataKey="value" stroke="#fff" strokeWidth={3}>
                              {pmtStatusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                            </Pie>
                            <Tooltip content={<ChartTooltip />} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <p className="text-2xl font-extrabold text-slate-900 leading-none">{total}</p>
                          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">Total</p>
                        </div>
                      </div>
                      <div className="space-y-2 mt-2">
                        {pmtStatusData.map(s => (
                          <div key={s.name} className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ background: s.color }} />
                            <span className="text-xs text-slate-600 flex-1">{s.name}</span>
                            <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: (total > 0 ? Math.round(s.value / total * 100) : 0) + '%', background: s.color }} />
                            </div>
                            <span className="text-xs font-bold text-slate-700 w-6 text-right">{s.value}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* Payment health bar */}
          <div className="rounded-2xl bg-white border border-slate-100 shadow-md p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">Payment Health</p>
                <p className="text-xs text-slate-400">Paid vs outstanding vs overdue by value</p>
              </div>
              <span className="text-2xl font-extrabold" style={{ color: pmtPaidPct >= 75 ? '#10b981' : pmtPaidPct >= 50 ? '#f59e0b' : '#ef4444' }}>
                {pmtPaidPct}%
              </span>
            </div>
            <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
              <div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: pmtGrand > 0 ? (pmtTotalPaid / pmtGrand * 100) + '%' : '0%' }} />
              <div className="h-full bg-amber-400 transition-all duration-700" style={{ width: pmtGrand > 0 ? ((getStat('pending').total + getStat('invoiced').total) / pmtGrand * 100) + '%' : '0%' }} />
              <div className="h-full bg-red-500 transition-all duration-700" style={{ width: pmtGrand > 0 ? (pmtOverdue / pmtGrand * 100) + '%' : '0%' }} />
            </div>
            <div className="flex items-center gap-6 mt-3">
              {[
                { label: 'Paid',        color: '#10b981', amt: pmtTotalPaid },
                { label: 'Outstanding', color: '#f59e0b', amt: getStat('pending').total + getStat('invoiced').total },
                { label: 'Overdue',     color: '#ef4444', amt: pmtOverdue },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                  <span className="text-xs text-slate-500">{s.label}</span>
                  <span className="text-xs font-bold text-slate-800">₹{s.amt.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
          </div>

          {/* Recent payments table */}
          <div className="rounded-2xl border border-slate-100 shadow-md bg-white overflow-hidden">
            <div className="px-6 pt-5 pb-3 border-b border-slate-100">
              <SectionTitle icon={CreditCard} title="Recent Payments" sub="Latest payment cycles" color="#10b981" />
            </div>
            {payments.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-slate-300 text-sm">No payments yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      {['Payment #', 'Terms', 'Orders', 'Taxable', 'GST', 'Total Due', 'Due Date', 'Status'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...payments].slice(0, 8).map(p => {
                      const statusColors: Record<string, string> = { paid: '#10b981', invoiced: '#3b82f6', pending: '#f59e0b', overdue: '#ef4444' };
                      const color = statusColors[p.status] || '#94a3b8';
                      const daysDiff = p.dueDate ? Math.floor((Date.now() - new Date(p.dueDate).getTime()) / 86400000) : 0;
                      return (
                        <tr key={p._id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ background: color }} />
                              <span className="text-sm font-semibold text-slate-800">{p.paymentNumber || '—'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                              {p.consolidatedInvoiceId?.paymentTerms || '—'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-slate-700 text-center">{p.orderIds?.length || 0}</td>
                          <td className="px-4 py-3 text-sm text-slate-700 whitespace-nowrap">₹{(p.tradeNxtPrice || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 text-sm text-slate-500 whitespace-nowrap">₹{(p.gstAmount || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 text-sm font-bold text-slate-900 whitespace-nowrap">₹{(p.totalDue || 0).toLocaleString('en-IN')}</td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className={'text-sm ' + (p.status === 'overdue' ? 'text-red-600 font-semibold' : 'text-slate-700')}>
                              {p.dueDate ? new Date(p.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                            </p>
                            {p.status === 'overdue' && daysDiff > 0 && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                            )}
                            {p.status === 'paid' && p.paidAt && (
                              <p className="text-[10px] text-emerald-600">Paid {new Date(p.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border"
                              style={{ background: color + '15', color, borderColor: color + '30' }}>
                              {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        {(branchAdmin ? catCountData : catData).length > 0 && (
          <div className="rounded-2xl border border-slate-100 shadow-md p-6 bg-white">
            <SectionTitle
              icon={Layers}
              title={branchAdmin ? 'Top Products by Volume' : 'Top Products by Spend'}
              sub={branchAdmin ? 'Most ordered items by quantity' : 'Top items by spend amount'}
              color="#10b981"
            />
            <div className="space-y-4">
              {(branchAdmin ? catCountData : catData).map(cat => (
                <div key={cat.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: cat.color }} />
                      <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900">
                        {branchAdmin ? `${cat.value} items` : `₹${cat.value.toLocaleString()}`}
                      </span>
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

        {/* ── fulfillment gauge + order-spend comparison ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Fulfillment Gauge */}
          <div className="rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white p-6">
            <SectionTitle icon={Target} title="Fulfillment Rate" sub="Orders successfully delivered" color="#10b981" />
            <div className="flex items-center justify-center">
              <div className="relative w-48 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" startAngle={180} endAngle={0}
                    data={[{ value: stats.rate, fill: stats.rate >= 75 ? '#10b981' : stats.rate >= 50 ? '#f59e0b' : '#ef4444' }]}>
                    <RadialBar dataKey="value" cornerRadius={10} background={{ fill: '#f1f5f9' }} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center mt-4">
                  <p className="text-3xl font-extrabold text-slate-900">{stats.rate.toFixed(0)}%</p>
                  <p className="text-xs text-slate-500 mt-1">Delivered</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="text-center p-3 bg-emerald-50 rounded-xl">
                <p className="text-lg font-bold text-emerald-700">{filtered.filter(o => o.status === 'delivered' || o.status === 'completed').length}</p>
                <p className="text-[10px] text-emerald-600">Delivered</p>
              </div>
              <div className="text-center p-3 bg-amber-50 rounded-xl">
                <p className="text-lg font-bold text-amber-700">{filtered.filter(o => ['pending','pending_approval','approved','processing','shipped'].includes(o.status)).length}</p>
                <p className="text-[10px] text-amber-600">In Progress</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-xl">
                <p className="text-lg font-bold text-red-700">{filtered.filter(o => ['cancelled','rejected'].includes(o.status)).length}</p>
                <p className="text-[10px] text-red-600">Cancelled</p>
              </div>
            </div>
          </div>

          {/* Orders vs Spend / Orders vs Items */}
          <div className="rounded-2xl border border-slate-100 shadow-md overflow-hidden bg-white">
            <div className="px-6 pt-6 pb-4">
              <SectionTitle
                icon={TrendingUp}
                title={branchAdmin ? 'Orders vs Items' : 'Orders vs Spend'}
                sub={branchAdmin ? 'Monthly orders · items ordered overlay' : 'Monthly comparison overlay'}
                color="#8b5cf6"
              />
            </div>
            <div className="px-2 pb-5">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={branchAdmin ? monthlyItems : monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false}
                      tickFormatter={branchAdmin ? undefined : (v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    {branchAdmin ? (
                      <>
                        <Line yAxisId="left" type="monotone" dataKey="Items" name="Items Ordered" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4, fill: '#10b981' }} activeDot={{ r: 6 }} />
                        <Line yAxisId="left" type="monotone" dataKey="PredictedItems" name="Predicted Items" stroke="#6ee7b7" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4, fill: '#6ee7b7', stroke: '#fff', strokeWidth: 2 }} />
                      </>
                    ) : (
                      <>
                        <Line yAxisId="left" type="monotone" dataKey="Orders" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 4, fill: '#8b5cf6' }} activeDot={{ r: 6 }} />
                        <Line yAxisId="left" type="monotone" dataKey="PredictedOrders" name="Predicted Orders" stroke="#c4b5fd" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4, fill: '#c4b5fd', stroke: '#fff', strokeWidth: 2 }} />
                        <Line yAxisId="right" type="monotone" dataKey="Spent" stroke="#0ea5e9" strokeWidth={2.5} dot={{ r: 4, fill: '#0ea5e9' }} activeDot={{ r: 6 }} strokeDasharray="5 5" />
                        <Line yAxisId="right" type="monotone" dataKey="PredictedSpent" name="Predicted Spend" stroke="#7dd3fc" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4, fill: '#7dd3fc', stroke: '#fff', strokeWidth: 2 }} />
                      </>
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* ── top products + insights ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Top Products */}
          <div className="rounded-2xl border border-slate-100 shadow-md bg-white p-6">
            <SectionTitle
              icon={ShoppingCart}
              title="Top Ordered Products"
              sub={branchAdmin ? 'Most ordered items by quantity' : 'Highest spend items this year'}
              color="#06b6d4"
            />
            {topProducts.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No product data available</p>
            ) : (
              <div className="space-y-3">
                {[...topProducts].sort((a, b) => branchAdmin ? b.qty - a.qty : b.spend - a.spend).map((p, i) => (
                  <div key={p.name} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.qty} units ordered</p>
                    </div>
                    {!branchAdmin && (
                      <p className="text-sm font-bold text-slate-900 flex-shrink-0">₹{p.spend.toLocaleString('en-IN')}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Insights Card */}
          <div className="rounded-2xl border border-slate-100 shadow-md bg-white p-6">
            <SectionTitle icon={Activity} title="Key Insights" sub="Performance highlights" color="#ec4899" />
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-sky-50 to-blue-50 border border-sky-100">
                <div className="w-12 h-12 rounded-xl bg-sky-100 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-6 h-6 text-sky-600" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">{avgProcessingDays} days</p>
                  <p className="text-xs text-slate-500">Avg. order processing time</p>
                </div>
              </div>
              {branchAdmin ? (
                <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <Package className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-slate-900">{new Set(filtered.flatMap(o => (o.items || []).map((it: any) => it.name || it.productId?.name))).size}</p>
                    <p className="text-xs text-slate-500">Unique products ordered</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-slate-900">₹{Math.round(stats.avg).toLocaleString('en-IN')}</p>
                    <p className="text-xs text-slate-500">Average order value</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-4 p-4 rounded-xl bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-100">
                <div className="w-12 h-12 rounded-xl bg-violet-100 flex items-center justify-center flex-shrink-0">
                  <Package className="w-6 h-6 text-violet-600" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-slate-900">{filtered.reduce((s, o) => s + (o.items?.length || 0), 0)}</p>
                  <p className="text-xs text-slate-500">Total line items processed</p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
  );
}
