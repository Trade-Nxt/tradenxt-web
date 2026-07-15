import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText, ChevronRight, Search, X, IndianRupee,
  CheckCircle2, Clock, XCircle, Send, ArrowRight, Eye
} from 'lucide-react';
import { invoiceService } from '@/services/invoiceService';

interface Invoice {
  _id: string;
  invoiceNumber: string;
  invoiceType?: string;
  invoiceDate: string;
  dueDate: string;
  status: string;
  amount: number;
  orderIds?: string[];
  billingPeriod?: { startDate: string; endDate: string };
  orderId?: { _id: string; orderNumber: string; placedBy?: { firstName: string; lastName: string; userType: string } };
}

const STATUS_CONFIG: Record<string, {
  label: string; badge: string; bar: string; dot: string; icon: any; rowBg: string;
}> = {
  paid:      { label: 'Paid',      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', dot: 'bg-emerald-500', icon: CheckCircle2, rowBg: 'hover:bg-emerald-50/40' },
  sent:      { label: 'Sent',      badge: 'bg-sky-50 text-sky-700 border-sky-200',             bar: 'bg-sky-500',     dot: 'bg-sky-500',     icon: Send,         rowBg: 'hover:bg-sky-50/40' },
  pending:   { label: 'Pending',   badge: 'bg-amber-50 text-amber-700 border-amber-200',       bar: 'bg-amber-400',   dot: 'bg-amber-400',   icon: Clock,        rowBg: 'hover:bg-amber-50/40' },
  cancelled: { label: 'Cancelled', badge: 'bg-slate-100 text-slate-600 border-slate-200',      bar: 'bg-slate-400',   dot: 'bg-slate-400',   icon: XCircle,      rowBg: 'hover:bg-slate-50' },
};

const FILTER_TABS = [
  { key: 'all',       label: 'All' },
  { key: 'sent',      label: 'Sent' },
  { key: 'paid',      label: 'Paid' },
  { key: 'pending',   label: 'Pending' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function InvoicesPage() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [allInvoices, setAllInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    invoiceService.getInvoices({})
      .then(r => { setAllInvoices(r.invoices || []); setInvoices(r.invoices || []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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

  const totalAmount  = allInvoices.reduce((s, i) => s + (i.amount || 0), 0);
  const paidAmount   = allInvoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
  const pendingCount = allInvoices.filter(i => i.status === 'pending').length;
  const sentCount    = allInvoices.filter(i => i.status === 'sent').length;

  const kpis = [
    { label: 'Total Invoices',  value: allInvoices.length,                          sub: 'all time',        icon: FileText,     gradient: 'from-sky-500 to-blue-600',      glow: 'shadow-sky-100' },
    { label: 'Total Billed',    value: `₹${totalAmount.toLocaleString('en-IN')}`,   sub: 'cumulative',      icon: IndianRupee,  gradient: 'from-violet-500 to-purple-600', glow: 'shadow-violet-100' },
    { label: 'Amount Paid',     value: `₹${paidAmount.toLocaleString('en-IN')}`,    sub: 'collected',       icon: CheckCircle2, gradient: 'from-emerald-500 to-teal-600',  glow: 'shadow-emerald-100' },
    { label: 'Pending',         value: pendingCount,                                sub: 'awaiting payment', icon: Clock,        gradient: 'from-amber-500 to-orange-500',  glow: 'shadow-amber-100' },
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
{/* ── PAGE HEADER ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
          <p className="text-sm text-slate-500 mt-0.5">{allInvoices.length} invoices · GST-compliant billing</p>
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
            <div className="mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${k.gradient} flex items-center justify-center shadow-md`}>
                <k.icon className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-xl font-bold text-slate-900 leading-none">{k.value}</p>
            <p className="text-xs text-slate-500 mt-1">{k.label}</p>
            <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">

        {/* ── TOOLBAR ── */}
        <div className="flex flex-col sm:flex-row gap-3">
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
          <div className="relative sm:w-56 flex-shrink-0">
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

        {/* ── INVOICE LIST ── */}
        {filteredInvoices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
            <div className="px-6 py-14 flex flex-col items-center text-center" style={{ background: 'linear-gradient(135deg, hsl(199,89%,97%) 0%, hsl(267,55%,97%) 100%)' }}>
              <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                {filter === 'all' ? 'No invoices yet' : `No ${filter} invoices`}
              </h3>
              <p className="text-slate-500 text-sm mb-4 max-w-xs">
                Invoices are generated automatically when orders are fulfilled.
              </p>
              {filter !== 'all' && (
                <button onClick={() => setFilter('all')} className="text-sm text-primary font-semibold hover:underline">
                  View all invoices
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50">
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Invoice</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Order Ref</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Placed By</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Invoice Date</div>
              <div className="col-span-1 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Due Date</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Amount</div>
              <div className="col-span-1 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Status</div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredInvoices.map(invoice => {
                const cfg = STATUS_CONFIG[invoice.status] ?? STATUS_CONFIG['pending'];
                const StatusIcon = cfg.icon;
                const isOverdue = invoice.status === 'pending' && new Date(invoice.dueDate) < new Date();
                return (
                  <div
                    key={invoice._id}
                    onClick={() => navigate(`/invoices/${invoice._id}`)}
                    className={`group cursor-pointer transition-colors ${cfg.rowBg}`}
                  >
                    <div className="flex items-center sm:grid sm:grid-cols-12 sm:gap-4 px-6 py-4">

                      {/* Invoice info */}
                      <div className="flex items-center gap-3 sm:col-span-2 flex-1 min-w-0">
                        <div className={`w-1 h-10 rounded-full flex-shrink-0 ${cfg.bar}`} />
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          cfg.bar === 'bg-emerald-500' ? 'bg-emerald-50' :
                          cfg.bar === 'bg-sky-500'     ? 'bg-sky-50' :
                          cfg.bar === 'bg-amber-400'   ? 'bg-amber-50' : 'bg-slate-100'
                        }`}>
                          <StatusIcon className={`w-4 h-4 ${
                            cfg.bar === 'bg-emerald-500' ? 'text-emerald-600' :
                            cfg.bar === 'bg-sky-500'     ? 'text-sky-600' :
                            cfg.bar === 'bg-amber-400'   ? 'text-amber-600' : 'text-slate-500'
                          }`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{invoice.invoiceNumber}</p>
                          {isOverdue && <p className="text-[10px] text-red-500 font-semibold mt-0.5">● Overdue</p>}
                        </div>
                      </div>

                      {/* Order ref */}
                      <div className="hidden sm:block sm:col-span-2">
                        {invoice.invoiceType === 'consolidated' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            NET · {invoice.orderIds?.length || 0} orders
                          </span>
                        ) : invoice.orderId ? (
                          <button
                            onClick={e => { e.stopPropagation(); navigate(`/orders/${invoice.orderId!._id}`); }}
                            className="text-xs font-semibold text-primary hover:text-primary-700 hover:underline transition-colors"
                          >
                            {invoice.orderId.orderNumber}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>

                      {/* Placed By */}
                      <div className="hidden sm:block sm:col-span-2">
                        {invoice.orderId?.placedBy ? (
                          <div>
                            <p className="text-sm text-slate-900 truncate">{invoice.orderId.placedBy.firstName} {invoice.orderId.placedBy.lastName}</p>
                            <p className="text-[10px] text-slate-400 uppercase">{invoice.orderId.placedBy.userType?.replace('_', ' ')}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>

                      {/* Invoice date */}
                      <div className="hidden sm:block sm:col-span-2">
                        <p className="text-sm text-slate-700">
                          {new Date(invoice.invoiceDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>

                      {/* Due date */}
                      <div className="hidden sm:block sm:col-span-1">
                        <p className={`text-xs ${isOverdue ? 'text-red-500 font-semibold' : 'text-slate-700'}`}>
                          {new Date(invoice.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                      </div>

                      {/* Amount */}
                      <div className="hidden sm:block sm:col-span-2">
                        <p className="text-sm font-bold text-slate-900">₹{invoice.amount.toLocaleString('en-IN')}</p>
                      </div>

                      {/* Status + action */}
                      <div className="flex items-center justify-end gap-2 sm:col-span-1 flex-shrink-0">
                        <span className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full border ${cfg.badge}`}>
                          {cfg.label}
                        </span>
                        {/* Mobile */}
                        <div className="sm:hidden text-right mr-1">
                          <p className="text-sm font-bold text-slate-900">₹{invoice.amount.toLocaleString('en-IN')}</p>
                          <span className={`text-[10px] font-semibold ${cfg.badge.split(' ')[1]}`}>
                            <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg.dot} mr-1`} />{cfg.label}
                          </span>
                        </div>
                        <Eye className="w-4 h-4 text-slate-300 group-hover:text-primary group-hover:scale-110 transition-all flex-shrink-0" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Showing <span className="font-semibold text-slate-600">{filteredInvoices.length}</span> of <span className="font-semibold text-slate-600">{allInvoices.length}</span> invoices
              </p>
              <p className="text-xs text-slate-500">
                Total: <span className="font-bold text-slate-900">₹{filteredInvoices.reduce((s, i) => s + i.amount, 0).toLocaleString('en-IN')}</span>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
