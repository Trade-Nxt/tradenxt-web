import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, Search, X, IndianRupee,
  CheckCircle2, Clock, XCircle, Send, Layers, AlertCircle, Hash, ExternalLink, CreditCard, Lock, Wallet
} from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';
import { paymentService } from '@/services/paymentService';
import { useAuthStore } from '@/stores/authStore';
import api from '@/services/api';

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
  const [section, setSection] = useState<'invoices' | 'consolidated'>(isBranchAdmin() ? 'invoices' : 'consolidated');
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([]);
  const [consolidated, setConsolidated] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [consolidatedFilter, setConsolidatedFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [payments, setPayments] = useState<Record<string, any>>({});
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payConfirm, setPayConfirm] = useState<{ pmtId: string; invoiceNumber: string; totalDue: number; invId: string } | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [livePaymentTerms, setLivePaymentTerms] = useState<string | null>(null);

  useEffect(() => {
    api.get('/wallet/my').then(r => setWalletBalance(r.data.data?.wallet?.balance ?? null)).catch(() => {});
    api.get('/invoice-settings/my').then(r => setLivePaymentTerms(r.data.data?.paymentTerms ?? null)).catch(() => {});
  }, []);

  const fetchAll = useCallback(() => {
    setLoading(true);
    Promise.all([
      invoiceService.getInvoices({}),
      invoiceService.getConsolidatedInvoices({})
    ])
      .then(([r1, r2]) => {
        setAllInvoices(r1.invoices || []);
        const cons: any[] = r2.invoices || [];
        setConsolidated(cons);
        // Fetch payment status for each consolidated invoice
        cons.forEach(inv => {
          paymentService.getPaymentByInvoice(inv._id)
            .then(r => setPayments(prev => ({ ...prev, [inv._id]: r.data })))
            .catch(() => setPayments(prev => ({ ...prev, [inv._id]: null })));
        });
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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
  // Use live InvoiceSetting value; fall back to what's stored on invoices
  const paymentTerms  = livePaymentTerms || consolidated[0]?.paymentTerms || allInvoices[0]?.paymentTerms || '—';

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
          <div className="flex gap-3">
            {/* Search — 60% */}
            <div className="relative w-[60%]">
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
                      {[['Invoice #','pl-6 pr-3'], ['Branch / Placed By','px-6'], ['Order','px-6'], ...(!isBranchAdmin() ? [['Consolidated','px-6']] : []), ['Amount','px-6'], ['Due Date','px-6'], ['Status','px-6'], ['Created','px-6']].map(([h, cls]) => (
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
                          {!isBranchAdmin() && (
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
                          )}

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
                            {(invoice as any).consolidatedInvoice?.forceClosedDueToSettingChange && (
                              <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                                ⚡ Force Closed
                              </span>
                            )}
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
          <div className="flex gap-3">
            {/* Search — 60% */}
            <div className="relative w-[60%]">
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
            {/* Status filter tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide bg-white border border-slate-200 rounded-2xl px-3 py-2 shadow-sm flex-1">
              {FILTER_TABS.map(tab => {
                const count = tab.key === 'all' ? consolidated.length : consolidated.filter(i => i.status === tab.key).length;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setConsolidatedFilter(tab.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                      consolidatedFilter === tab.key
                        ? 'gradient-brand text-white shadow-brand'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                    {count > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                        consolidatedFilter === tab.key ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          {(() => {
            const q = search.trim().toLowerCase();
            const filteredConsolidated = consolidated
              .filter(i => consolidatedFilter === 'all' || i.status === consolidatedFilter)
              .filter(i => !q || i.invoiceNumber?.toLowerCase().includes(q));
            return filteredConsolidated.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md px-6 py-14 flex flex-col items-center text-center">
              <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
                <Layers className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                {consolidatedFilter === 'all' ? 'No consolidated invoices yet' : `No ${consolidatedFilter} consolidated invoices`}
              </h3>
              <p className="text-slate-500 text-sm max-w-xs">Consolidated invoices are created for Net payment term customers and grow with each delivery.</p>
              {consolidatedFilter !== 'all' && (
                <button onClick={() => setConsolidatedFilter('all')} className="mt-4 text-sm text-primary font-semibold hover:underline">View all</button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead className="bg-slate-50">
                    <tr>
                      {[
                        ['Invoice #',       'pl-6 pr-3 text-left'],
                        ['Branch',          'px-4 text-left'],
                        ['Billing Period',  'px-4 text-left'],
                        ['GSTIN',          'px-4 text-left'],
                        ['Entity',          'px-4 text-left'],
                        ['Terms',           'px-4 text-left'],
                        ['Orders',          'px-4 text-center'],
                        ['Amount',          'px-4 text-right'],
                        ['Due Date',        'px-4 text-left'],
                        ['Status',          'px-4 text-left'],
                        ['',               'px-4 text-right'],
                      ].map(([h, cls]) => (
                        <th key={h} className={`${cls} py-3 text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredConsolidated.map(inv => {
                      const cfg        = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG['pending'];
                      const StatusIcon = cfg.icon;
                      const isOverdue  = inv.status === 'overdue';
                      const daysDiff   = Math.floor((Date.now() - new Date(inv.dueDate).getTime()) / 86400000);
                      const start      = inv.billingPeriod?.startDate ? fmt(inv.billingPeriod.startDate) : null;
                      const gstin      = inv.billingAddress?.gstin || '—';
                      const tradeName  = inv.billingAddress?.gstTradeName || inv.billingAddress?.branchName || '—';
                      const location   = [inv.billingAddress?.city, inv.billingAddress?.state].filter(Boolean).join(', ');
                      const branchName = inv.branchId ? (inv.branchId.branchName || inv.branchId.companyName) : 'Headquarters';
                      const pmt        = payments[inv._id];
                      const pmtLoaded  = inv._id in payments;
                      return (
                        <tr key={inv._id} className={`transition-colors ${cfg.rowBg}`}>

                          {/* Invoice # */}
                          <td className="pl-6 pr-3 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className={`w-[3px] h-8 rounded-full flex-shrink-0 ${cfg.bar}`} />
                              <div>
                                <p className="text-sm font-bold text-slate-900">{inv.invoiceNumber}</p>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wide">Consolidated</p>
                              </div>
                            </div>
                          </td>

                          {/* Branch */}
                          <td className="px-4 py-3">
                            <p className="text-xs font-semibold text-slate-900 whitespace-nowrap">{branchName}</p>
                          </td>

                          {/* Billing Period */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            {start ? (
                              <>
                                <p className="text-xs text-slate-700">{start}</p>
                                <p className="text-[10px] text-slate-400">→ {fmt(inv.dueDate)}</p>
                              </>
                            ) : <span className="text-xs text-slate-300">—</span>}
                          </td>

                          {/* GSTIN */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className="text-base font-mono font-bold text-slate-800">{gstin}</p>
                          </td>

                          {/* Entity */}
                          <td className="px-4 py-3">
                            <p className="text-xs text-slate-500 max-w-[180px] truncate">{tradeName}</p>
                            {location && <p className="text-[10px] text-slate-400 mt-0.5">{location}</p>}
                          </td>

                          {/* Terms */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                              {inv.paymentTerms}
                            </span>
                          </td>

                          {/* Orders */}
                          <td className="px-4 py-3 whitespace-nowrap text-center">
                            <p className="text-sm font-bold text-slate-900">{inv.orderIds?.length || 0}</p>
                            <p className="text-[10px] text-slate-400">order{(inv.orderIds?.length || 0) !== 1 ? 's' : ''}</p>
                          </td>

                          {/* Amount */}
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            <p className="text-sm font-bold text-slate-900">₹{(inv.amount || 0).toLocaleString('en-IN')}</p>
                          </td>

                          {/* Due Date */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <p className={`text-xs ${isOverdue ? 'text-red-600 font-semibold' : 'text-slate-900'}`}>{fmt(inv.dueDate)}</p>
                            {isOverdue && daysDiff > 0
                              ? <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                              : inv.status !== 'paid' && daysDiff < 0
                                ? <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                    Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                                  }`}>in {Math.abs(daysDiff)}d</span>
                                : null
                            }
                            {(inv as any).forceClosedDueToSettingChange && (
                              <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                                ⚡ Force Closed
                              </span>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                              <StatusIcon className="w-3 h-3" />{cfg.label}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5 w-[280px]">
                              <button
                                onClick={() => navigate(`/invoices/${inv._id}`)}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap flex-1"
                              >
                                <FileText className="w-3 h-3" /> Detailed Invoice
                              </button>
                              {pmtLoaded && (() => {
                                if (!pmt) return (
                                  <button disabled className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-slate-100 text-slate-400 rounded-xl cursor-not-allowed border border-slate-200 flex-1">
                                    <CreditCard className="w-3 h-3" /> No Slip Yet
                                  </button>
                                );
                                if (pmt.status === 'paid') return (
                                  <button
                                    onClick={() => navigate(`/payments/${pmt._id}`)}
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl hover:bg-emerald-100 transition-colors whitespace-nowrap flex-1"
                                  >
                                    <CheckCircle2 className="w-3 h-3" /> Paid · Receipt
                                  </button>
                                );
                                return (
                                  <button
                                    onClick={() => setPayConfirm({ pmtId: pmt._id, invoiceNumber: inv.invoiceNumber, totalDue: pmt.totalDue || 0, invId: inv._id })}
                                    disabled={payingId === pmt._id}
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 text-black rounded-xl hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 transition-all shadow-sm whitespace-nowrap flex-1"
                                  >
                                    <Lock className="w-3 h-3" />
                                    {payingId === pmt._id ? 'Processing…' : 'Pay Now'}
                                  </button>
                                );
                              })()}
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  Showing <span className="font-semibold text-slate-600">{filteredConsolidated.length}</span> of <span className="font-semibold text-slate-600">{consolidated.length}</span>
                </p>
                <p className="text-xs text-slate-500">
                  Total: <span className="font-bold text-slate-900">₹{filteredConsolidated.reduce((s, i) => s + (i.amount || 0), 0).toLocaleString('en-IN')}</span>
                </p>
              </div>
            </div>
          );
          })()}
        </div>
      )}
      {/* Pay Now Confirmation Modal */}
      {payConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 animate-in zoom-in-95 fade-in duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg mx-auto mb-4">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <div className="text-center space-y-1 mb-6">
              <h3 className="text-lg font-bold text-slate-900">Confirm Payment</h3>
              <p className="text-sm text-slate-500">{payConfirm.invoiceNumber}</p>
              <p className="text-3xl font-bold text-slate-900 mt-3">
                ₹{payConfirm.totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-slate-400">will be deducted from your wallet</p>
            </div>
            {walletBalance !== null && (
              <div className="bg-slate-50 rounded-2xl px-4 py-3 mb-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5" />Current Balance</span>
                  <span className="font-semibold text-slate-900">₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Payment Amount</span>
                  <span className="font-semibold text-red-500">- ₹{payConfirm.totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Balance After Payment</span>
                  <span className={`font-bold ${walletBalance - payConfirm.totalDue < 0 ? 'text-red-700' : 'text-emerald-800'}`}>
                    ₹{(walletBalance - payConfirm.totalDue).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setPayConfirm(null)}
                disabled={!!payingId}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setPayingId(payConfirm.pmtId);
                  try {
                    await paymentService.pay(payConfirm.pmtId);
                    setPayments(prev => ({ ...prev, [payConfirm.invId]: { ...prev[payConfirm.invId], status: 'paid' } }));
                    setPayConfirm(null);
                    navigate(`/payments/${payConfirm.pmtId}`);
                  } catch (e: any) {
                    alert(e.response?.data?.error || 'Payment failed');
                  }
                  setPayingId(null);
                }}
                disabled={!!payingId}
                className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-black text-sm font-semibold hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 transition-all shadow-sm"
              >
                {payingId ? 'Processing…' : 'Pay Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
