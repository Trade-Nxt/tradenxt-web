import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Search, X, IndianRupee,
  CheckCircle2, Clock, XCircle, Send, Layers, AlertCircle, ChevronDown, Hash, ExternalLink, CreditCard
} from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { branchService } from '@/services/branchService';
import { useAuthStore } from '@/stores/authStore';

interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceType?: string;
  invoiceDate: string;
  dueDate: string;
  status: string;
  amount: number;
  branchId?: { _id: string; branchName?: string; companyName?: string } | null;
  customerId?: { _id: string; companyName?: string };
  orderIds?: Array<{ _id: string; orderNumber: string }>;
  billingPeriod?: { startDate: string; endDate: string };
  billingAddress?: { gstin?: string; gstTradeName?: string; city?: string; state?: string };
  paymentTerms?: string;
  orderId?: { _id: string; orderNumber: string; placedBy?: { firstName: string; lastName: string; userType: string } };
  consolidatedInvoice?: { _id: string; invoiceNumber: string };
}

const STATUS_CONFIG: Record<string, { label: string; badge: string; bar: string; dot: string; icon: any; rowBg: string }> = {
  paid:      { label: 'Paid',      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', dot: 'bg-emerald-500', icon: CheckCircle2, rowBg: 'hover:bg-emerald-50/40' },
  sent:      { label: 'Sent',      badge: 'bg-sky-50 text-sky-700 border-sky-200',             bar: 'bg-sky-500',     dot: 'bg-sky-500',     icon: Send,         rowBg: 'hover:bg-sky-50/40' },
  overdue:   { label: 'Overdue',   badge: 'bg-red-50 text-red-700 border-red-200',             bar: 'bg-red-500',     dot: 'bg-red-500',     icon: AlertCircle,  rowBg: 'hover:bg-red-50/40' },
  pending:   { label: 'Pending',   badge: 'bg-amber-50 text-amber-700 border-amber-200',       bar: 'bg-amber-400',   dot: 'bg-amber-400',   icon: Clock,        rowBg: 'hover:bg-amber-50/40' },
  cancelled: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200',      bar: 'bg-slate-400',   dot: 'bg-slate-400',   icon: XCircle,      rowBg: 'hover:bg-slate-50' },
};

const FILTER_TABS = [
  { key: 'all',      label: 'All' },
  { key: 'sent',     label: 'Sent' },
  { key: 'overdue',  label: 'Overdue' },
  { key: 'paid',     label: 'Paid' },
  { key: 'cancelled',label: 'Cancelled' },
];

const SECTION_TABS = [
  { key: 'consolidated', label: 'Consolidated Invoices', icon: Layers },
  { key: 'invoices', label: 'Invoices', icon: FileText },
];

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function InvoicesPage() {
  const navigate = useNavigate();
  const { user, isCentralAdmin, isBranchAdmin } = useAuthStore();
  const showPrice = !isBranchAdmin();
  const [section, setSection] = useState<'invoices' | 'consolidated'>('consolidated');
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([]);
  const [consolidated, setConsolidated] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Branch filter (web portal: user's own customer branches)
  const [branches, setBranches]         = useState<any[]>([]);
  const [filterBranch, setFilterBranch] = useState('');

  // Load branches for this customer
  useEffect(() => {
    const custId = (user as any)?.customerId?._id || (user as any)?.customerId;
    if (!custId) return;
    branchService.getBranches(custId, { limit: 100 })
      .then(r => setBranches(r.branches || r.data?.branches || []))
      .catch(() => {});
  }, [user]);

  const fetchAll = useCallback(() => {
    setLoading(true);
    // 'hq' means no branchId (headquarters orders)
    const params: any = filterBranch === 'hq' ? { branchId: 'none' } : filterBranch ? { branchId: filterBranch } : {};
    Promise.all([
      invoiceService.getInvoices(params),
      invoiceService.getConsolidatedInvoices(params)
    ])
      .then(([r1, r2]) => {
        setAllInvoices(r1.invoices || []);
        setConsolidated(r2.invoices || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filterBranch]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: allInvoices.length };
    allInvoices.forEach(i => { c[i.status] = (c[i.status] || 0) + 1; });
    return c;
  }, [allInvoices]);

  const filteredInvoices = useMemo(() => {
    let list = allInvoices;
    if (filter !== 'all') list = list.filter(i => i.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(i =>
        i.invoiceNumber?.toLowerCase().includes(q) ||
        i.orderId?.orderNumber?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allInvoices, filter, search]);

  const totalAmount   = allInvoices.reduce((s, i) => s + (i.amount || 0), 0);
  const paidAmount    = allInvoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
  const overdueAmount = allInvoices.filter(i => i.status === 'overdue').reduce((s, i) => s + (i.amount || 0), 0);
  // Derive payment terms from consolidated invoices (all share the same terms per entity)
  const paymentTerms  = consolidated[0]?.paymentTerms || allInvoices[0]?.paymentTerms || '—';

  const kpis = [
    {
      label: 'Total Invoices', value: allInvoices.length, sub: 'all time',
      icon: FileText, gradient: 'from-sky-500 to-blue-600', bg: 'bg-sky-50',
      detail: `${counts['sent'] || 0} pending · ${counts['paid'] || 0} paid`,
    },
    {
      label: 'Total Billed', value: showPrice ? `₹${totalAmount.toLocaleString('en-IN')}` : '***', sub: 'cumulative',
      icon: IndianRupee, gradient: 'from-violet-500 to-purple-600', bg: 'bg-violet-50',
      detail: showPrice ? `₹${overdueAmount.toLocaleString('en-IN')} overdue` : '***',
    },
    {
      label: 'Amount Paid', value: showPrice ? `₹${paidAmount.toLocaleString('en-IN')}` : '***', sub: 'collected',
      icon: CheckCircle2, gradient: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50',
      detail: showPrice && totalAmount > 0 ? `${Math.round(paidAmount / totalAmount * 100)}% of total` : '—',
    },
    {
      label: 'Consolidated', value: consolidated.length, sub: 'active cycles',
      icon: Layers, gradient: 'from-amber-500 to-orange-500', bg: 'bg-amber-50',
      detail: `${consolidated.filter(i => i.status === 'overdue').length} overdue`,
    },
    {
      label: 'Payment Terms', value: paymentTerms, sub: 'your billing cycle',
      icon: CreditCard, gradient: 'from-rose-500 to-pink-600', bg: 'bg-rose-50',
      detail: paymentTerms !== '—' ? `Due ${paymentTerms.replace('Net ', '')} days after delivery` : 'Not configured',
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Loading invoices…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
        <p className="text-sm text-slate-500 mt-0.5">GST-compliant billing</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-100 p-4 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between min-h-[120px]">
            <div className="flex items-start justify-between gap-2">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${k.gradient} flex items-center justify-center shadow-md flex-shrink-0`}>
                <k.icon className="w-4 h-4 text-white" />
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${k.bg} text-slate-600 uppercase tracking-wide`}>{k.sub}</span>
            </div>
            <div className="mt-3">
              <p className="text-lg font-bold text-slate-900 leading-none truncate">{k.value}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{k.label}</p>
              <p className="text-[10px] text-slate-400 mt-0.5 truncate">{k.detail}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Section Tabs — consolidated hidden only for branch_admin */}
      <div className="flex gap-1 bg-slate-100 rounded-2xl p-1 w-fit">
        {SECTION_TABS.filter(tab => tab.key === 'invoices' || !isBranchAdmin()).map(tab => (
          <button
            key={tab.key}
            onClick={() => setSection(tab.key as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              section === tab.key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── INVOICES SECTION ── */}
      {section === 'invoices' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Status filter tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide bg-white border border-slate-200 rounded-2xl px-3 py-2 shadow-sm flex-1">
              {FILTER_TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                    filter === tab.key
                      ? 'gradient-brand text-white shadow-brand'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                  {(counts[tab.key] ?? 0) > 0 && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      filter === tab.key ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                    }`}>{counts[tab.key]}</span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex gap-2 flex-shrink-0">
              {/* Branch filter */}
              {branches.length > 0 && (
                <div className="relative">
                  <select
                    value={filterBranch}
                    onChange={e => setFilterBranch(e.target.value)}
                    className="pl-3 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-sm appearance-none"
                  >
                    <option value="">All Branches</option>
                    <option value="hq">Headquarters</option>
                    {branches.map((b: any) => (
                      <option key={b._id} value={b._id}>{b.branchName || b.companyName}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                </div>
              )}
              {/* Search */}
              <div className="relative w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search invoice / order…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-sm"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                    <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md px-6 py-14 flex flex-col items-center text-center">
              <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                {filter === 'all' ? 'No invoices yet' : `No ${filter} invoices`}
              </h3>
              <p className="text-slate-500 text-sm max-w-xs">Invoices are generated automatically when orders are delivered.</p>
              {filter !== 'all' && (
                <button onClick={() => setFilter('all')} className="mt-4 text-sm text-primary font-semibold hover:underline">View all invoices</button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      {[['Invoice #','pl-6 pr-3'], ['Branch / Placed By','px-6'], ['Order','px-6'], ['Consolidated','px-6'], ['Amount','px-6'], ['Due Date','px-6'], ['Status','px-6'], ['Created','px-6']].map(([h, cls]) => (
                        <th key={h} className={`${cls} py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvoices.map(invoice => {
                      const cfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG['sent'];
                      const StatusIcon = cfg.icon;
                      const isOverdue = invoice.status === 'overdue';
                      const daysDiff  = Math.floor((Date.now() - new Date(invoice.dueDate).getTime()) / 86400000);
                      const placedBy  = invoice.orderId?.placedBy;
                      return (
                        <tr key={invoice._id} className={`transition-colors ${cfg.rowBg}`}>

                          {/* Invoice # */}
                          <td className="pl-6 pr-3 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-[3px] h-8 rounded-full flex-shrink-0 ${cfg.bar}`} />
                              <div>
                                <p className="text-sm font-semibold text-slate-900">{invoice.invoiceNumber}</p>
                                <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">
                                  {invoice.invoiceType === 'combined' ? 'Combined' : 'Single'}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Branch / Placed By */}
                          <td className="px-6 py-4">
                            <p className="text-sm font-medium text-slate-900">
                              {invoice.branchId ? (invoice.branchId.branchName || invoice.branchId.companyName) : 'Headquarters'}
                            </p>
                            {placedBy && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <span className="text-xs text-slate-500">{placedBy.firstName} {placedBy.lastName}</span>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                  placedBy.userType === 'central_admin' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {placedBy.userType === 'central_admin' ? 'Central Admin' : 'Branch Admin'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Order */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            {invoice.orderId
                              ? <button
                                  onClick={e => { e.stopPropagation(); navigate(`/orders/${invoice.orderId!._id}`); }}
                                  className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200 hover:bg-primary/5 hover:text-primary hover:border-primary/30 transition-colors"
                                >
                                  <Hash className="w-2.5 h-2.5" />{invoice.orderId.orderNumber}
                                </button>
                              : <span className="text-sm text-slate-300">—</span>}
                          </td>

                          {/* Consolidated */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            {invoice.consolidatedInvoice ? (
                              <button
                                onClick={e => { e.stopPropagation(); navigate(`/invoices/${invoice.consolidatedInvoice!._id}`); }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                              >
                                <Layers className="w-3 h-3" />
                                {invoice.consolidatedInvoice.invoiceNumber}
                                <ExternalLink className="w-2.5 h-2.5" />
                              </button>
                            ) : (
                              <span className="text-sm text-slate-300">—</span>
                            )}
                          </td>

                          {/* Amount */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <p className="text-sm font-semibold text-slate-900">
                              {showPrice ? `₹${(invoice.amount || 0).toLocaleString('en-IN')}` : '***'}
                            </p>
                          </td>

                          {/* Due Date */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <p className={`text-sm ${isOverdue ? 'text-red-600 font-medium' : 'text-slate-900'}`}>
                              {new Date(invoice.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                            {isOverdue && daysDiff > 0
                              ? <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                              : invoice.status === 'sent' && daysDiff < 0
                                ? <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                    Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                                  }`}>in {Math.abs(daysDiff)}d</span>
                                : null
                            }
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.badge}`}>
                              <StatusIcon className="w-3 h-3" />{cfg.label}
                            </span>
                          </td>

                          {/* Created */}
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                            {fmt(invoice.invoiceDate)}
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <p className="text-xs text-slate-400">Showing <span className="font-semibold text-slate-600">{filteredInvoices.length}</span> of <span className="font-semibold text-slate-600">{allInvoices.length}</span></p>
                {showPrice && <p className="text-xs text-slate-500">Total: <span className="font-bold text-slate-900">₹{filteredInvoices.reduce((s, i) => s + i.amount, 0).toLocaleString('en-IN')}</span></p>}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CONSOLIDATED INVOICES SECTION ── */}
      {section === 'consolidated' && !isBranchAdmin() && (
        <div className="space-y-4">
          {/* Branch filter for consolidated */}
          {branches.length > 0 && (
            <div className="flex items-center gap-3">
              <div className="relative">
                <select
                  value={filterBranch}
                  onChange={e => setFilterBranch(e.target.value)}
                  className="pl-3 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-sm appearance-none"
                >
                  <option value="">All Branches</option>
                  <option value="hq">Headquarters</option>
                  {branches.map((b: any) => (
                    <option key={b._id} value={b._id}>{b.branchName || b.companyName}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              </div>
              {filterBranch && (
                <button onClick={() => setFilterBranch('')} className="text-xs text-slate-500 hover:text-slate-700">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
          {consolidated.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md px-6 py-14 flex flex-col items-center text-center">
              <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
                <Layers className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">No consolidated invoices yet</h3>
              <p className="text-slate-500 text-sm max-w-xs">Consolidated invoices are created for Net payment term customers and grow with each delivery.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
              <div className="divide-y divide-slate-100">
                {consolidated.map(inv => {
                  const cfg        = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG['pending'];
                  const StatusIcon = cfg.icon;
                  const isOverdue  = inv.status === 'overdue';
                  const daysDiff   = Math.floor((Date.now() - new Date(inv.dueDate).getTime()) / 86400000);
                  const start      = inv.billingPeriod?.startDate ? fmt(inv.billingPeriod.startDate) : '—';
                  const gstin      = inv.billingAddress?.gstin || '—';
                  const tradeName  = inv.billingAddress?.gstTradeName || '—';
                  const location   = [inv.billingAddress?.city, inv.billingAddress?.state].filter(Boolean).join(', ') || '—';
                  const branchName = inv.branchId ? (inv.branchId.branchName || inv.branchId.companyName) : 'Headquarters';
                  return (
                    <div
                      key={inv._id}
                      onClick={() => navigate(`/invoices/${inv._id}`)}
                      className={`group cursor-pointer transition-colors ${cfg.rowBg}`}
                    >
                      <div className="px-6 py-5 flex gap-4">

                        {/* Left: accent bar + icon */}
                        <div className="flex gap-3 flex-shrink-0 items-start pt-0.5">
                          <div className={`w-0.5 self-stretch rounded-full ${cfg.bar}`} />
                          <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center">
                            <Layers className="w-4 h-4 text-amber-600" />
                          </div>
                        </div>

                        {/* Right */}
                        <div className="flex-1 min-w-0 space-y-2">

                          {/* Row 1: invoice # + amount/status */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-base font-bold text-slate-900 leading-none">{inv.invoiceNumber}</p>
                              <p className="text-sm text-slate-600">{inv.customerId?.companyName ? `${inv.customerId.companyName} — ` : ''}{branchName}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-base font-bold text-slate-900">₹{(inv.amount || 0).toLocaleString('en-IN')}</p>
                              <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border mt-1 ${cfg.badge}`}>
                                <StatusIcon className="w-3 h-3" />{cfg.label}
                              </span>
                            </div>
                          </div>

                          {/* Row 2: due date tag + metadata chips */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            {/* Due date with tag */}
                            <span className={`text-[11px] font-medium ${isOverdue ? 'text-red-600' : 'text-slate-500'}`}>
                              Due {fmt(inv.dueDate)}
                            </span>
                            {isOverdue && daysDiff > 0
                              ? <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                              : inv.status === 'sent' && daysDiff < 0
                                ? <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                    Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                                  }`}>in {Math.abs(daysDiff)}d</span>
                                : null
                            }
                            <span className="text-slate-200 text-[11px]">|</span>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                              {inv.paymentTerms}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              <span className="text-slate-400 mr-1">GSTIN</span>
                              <span className="font-mono font-semibold text-slate-700 tracking-wide">{gstin}</span>
                            </span>
                            <span className="text-[11px] text-slate-400">{tradeName}</span>
                            <span className="text-[11px] text-slate-400">{location}</span>
                            <span className="text-slate-200 text-[11px]">|</span>
                            <span className="text-[11px] text-slate-500">
                              {start} → <span className="font-medium text-slate-700">{fmt(inv.dueDate)}</span>
                            </span>
                            <span className="text-slate-200 text-[11px]">|</span>
                            <span className="text-[11px] font-semibold text-slate-600">
                              {inv.orderIds?.length || 0} order{(inv.orderIds?.length || 0) !== 1 ? 's' : ''}
                            </span>
                          </div>

                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  <span className="font-semibold text-slate-600">{consolidated.length}</span> consolidated invoice{consolidated.length !== 1 ? 's' : ''}
                </p>
                <p className="text-xs text-slate-500">
                  Total: <span className="font-bold text-slate-900">₹{consolidated.reduce((s, i) => s + (i.amount || 0), 0).toLocaleString('en-IN')}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
