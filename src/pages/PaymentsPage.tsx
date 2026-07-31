import { useState, useEffect } from 'react';
import {
  CreditCard, CheckCircle2, Clock, AlertCircle, IndianRupee,
  Wallet, Shield, Layers, Lock, ExternalLink, Send, Receipt
} from 'lucide-react';
import api from '@/services/api';
import { useNavigate } from 'react-router-dom';

function fmt(d: string) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

const STATUS_CONFIG: Record<string, { label: string; badge: string; bar: string; icon: any }> = {
  pending:  { label: 'Pending',  badge: 'bg-amber-50 text-amber-700 border-amber-200',       bar: 'bg-amber-400',   icon: Clock },
  invoiced: { label: 'Invoiced', badge: 'bg-sky-50 text-sky-700 border-sky-200',             bar: 'bg-sky-500',     icon: Send },
  paid:     { label: 'Paid',     badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', bar: 'bg-emerald-500', icon: CheckCircle2 },
  overdue:  { label: 'Overdue',  badge: 'bg-red-50 text-red-700 border-red-200',             bar: 'bg-red-500',     icon: AlertCircle },
};

export default function PaymentsPage() {
  const [payments, setPayments]         = useState<any[]>([]);
  const [stats, setStats]               = useState<any[]>([]);
  const [loading, setLoading]           = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [paying, setPaying]             = useState<string | null>(null);
  const [payConfirm, setPayConfirm]     = useState<{ id: string; amount: number; invoiceNumber?: string } | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [page, setPage]   = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const LIMIT = 10;
  const navigate = useNavigate();

  useEffect(() => { setPage(1); }, [filterStatus]);
  useEffect(() => { fetchPayments(); }, [filterStatus, page]);
  useEffect(() => { fetchWallet(); }, []);

  const fetchWallet = async () => {
    try { const r = await api.get('/wallet/my'); setWalletBalance(r.data.data?.wallet?.balance || 0); }
    catch { /* silent */ }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params: any = { limit: LIMIT, page };
      if (filterStatus) params.status = filterStatus;
      const r = await api.get('/payments/my-payments', { params });
      setPayments(r.data.data || []);
      setStats(r.data.stats || []);
      setTotal(r.data.pagination?.total || 0);
      setPages(r.data.pagination?.pages || 0);
    } catch { /* silent */ }
    setLoading(false);
  };

  const handlePay = async (id: string, amount: number) => {
    setPaying(id);
    try { await api.post(`/payments/my-payments/${id}/pay`); fetchPayments(); fetchWallet(); }
    catch (e: any) { alert(e.response?.data?.error || 'Payment failed'); }
    setPaying(null);
    setPayConfirm(null);
  };

  const getStat = (s: string) => stats.find((x: any) => x._id === s) || { total: 0, count: 0 };
  const totalDue    = getStat('pending').total + getStat('invoiced').total + getStat('overdue').total;
  const totalPaid   = getStat('paid').total;
  const overdueAmt  = getStat('overdue').total;
  const overdueCount = getStat('overdue').count;

  const kpis = [
    { icon: Wallet,       label: 'Wallet Balance',   value: walletBalance ?? 0, gradient: 'from-indigo-500 to-purple-600', sub: 'Available funds',   onClick: () => navigate('/wallet') },
    { icon: IndianRupee,  label: 'Total Outstanding', value: totalDue,          gradient: 'from-amber-500 to-orange-500', sub: 'Across all cycles' },
    { icon: CheckCircle2, label: 'Total Paid',        value: totalPaid,         gradient: 'from-emerald-500 to-teal-600', sub: 'Settled invoices' },
    { icon: Clock,        label: 'Awaiting Payment',  value: getStat('pending').total + getStat('invoiced').total, gradient: 'from-sky-500 to-blue-600', sub: `${getStat('pending').count + getStat('invoiced').count} invoices` },
    { icon: AlertCircle,  label: 'Overdue',           value: overdueAmt,        gradient: 'from-rose-500 to-red-600',    sub: `${overdueCount} invoice${overdueCount !== 1 ? 's' : ''}`, urgent: overdueAmt > 0 },
  ];

  return (
    <div className="space-y-5">

      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
          <span className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-700">
            <Lock className="w-3 h-3" /> Secured
          </span>
        </div>
        <p className="text-sm text-slate-500 mt-0.5">Each payment is linked to a consolidated invoice — covering all orders in that billing cycle.</p>
      </div>

      {/* Trust bar */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-emerald-500" />256-bit encrypted transactions</span>
        <span className="flex items-center gap-1.5"><Lock className="w-3.5 h-3.5 text-blue-500" />Escrow-protected payments</span>
        <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500" />Consolidated billing cycles</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {kpis.map(k => (
          <div
            key={k.label}
            onClick={k.onClick}
            className={`bg-white rounded-2xl border border-slate-100 p-4 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between min-h-[120px] ${k.onClick ? 'cursor-pointer' : ''} ${(k as any).urgent ? 'border-rose-200' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${k.gradient} flex items-center justify-center shadow-md flex-shrink-0`}>
                <k.icon className="w-4 h-4 text-white" />
              </div>
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-wide ${(k as any).urgent ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-500'}`}>{k.sub}</span>
            </div>
            <div className="mt-3">
              <p className={`text-lg font-bold leading-none ${(k as any).urgent ? 'text-rose-600' : 'text-slate-900'}`}>₹{(k.value || 0).toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-500 mt-1 font-medium">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter + table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 bg-slate-50">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</span>
          {[['', 'All'], ['invoiced', 'Invoiced'], ['pending', 'Pending'], ['overdue', 'Overdue'], ['paid', 'Paid']].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setFilterStatus(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterStatus === val ? 'bg-primary text-white shadow-sm' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-400">Loading payment records…</p>
            </div>
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-6">
            <div className="w-14 h-14 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
              <CreditCard className="w-7 h-7 text-white" />
            </div>
            <h3 className="font-bold text-slate-900 mb-1">No payment records</h3>
            <p className="text-slate-500 text-sm max-w-xs">Payments are generated once a consolidated invoice cycle closes.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    ['Payment #',          'pl-6 pr-3 text-left'],
                    ['Consolidated Invoice','px-4 text-left'],
                    ['Payment Terms',       'px-4 text-left'],
                    ['Orders',             'px-4 text-center'],
                    ['Taxable Amount',     'px-4 text-right'],
                    ['GST',               'px-4 text-right'],
                    ['Total Due',         'px-4 text-right'],
                    ['Due Date',          'px-4 text-left'],
                    ['Status',            'px-4 text-left'],
                    ['',                  'px-4 text-right'],
                  ].map(([h, cls]) => (
                    <th key={h} className={`${cls} py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payments.map(p => {
                  const inv        = p.consolidatedInvoiceId;
                  const cfg        = STATUS_CONFIG[p.status] ?? STATUS_CONFIG['pending'];
                  const StatusIcon = cfg.icon;
                  const isOverdue  = p.status === 'overdue';
                  const isPaid     = p.status === 'paid';
                  const orderCount = p.orderIds?.length || inv?.orderIds?.length || 0;
                  const daysDiff   = p.dueDate ? Math.floor((Date.now() - new Date(p.dueDate).getTime()) / 86400000) : 0;

                  return (
                    <tr key={p._id} className="hover:bg-slate-50 transition-colors">

                      {/* Payment # */}
                      <td className="pl-6 pr-3 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-[3px] h-9 rounded-full flex-shrink-0 ${cfg.bar}`} />
                          <div>
                            <p className="text-sm font-bold text-slate-900">{p.paymentNumber || '—'}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wide">Client Payment</p>
                          </div>
                        </div>
                      </td>

                      {/* Consolidated Invoice — navigatable amber pill */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {inv?._id ? (
                          <button
                            onClick={() => navigate(`/invoices/${inv._id}`)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors"
                          >
                            <Layers className="w-3 h-3" />
                            {inv.invoiceNumber}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </button>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                        {inv?.invoiceDate && (
                          <p className="text-[10px] text-slate-400 mt-1">{fmt(inv.invoiceDate)}</p>
                        )}
                      </td>

                      {/* Payment Terms */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {inv?.paymentTerms ? (
                          <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                            {inv.paymentTerms}
                          </span>
                        ) : <span className="text-xs text-slate-300">—</span>}
                        {inv?.forceClosedDueToSettingChange && (
                          <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                            ⚡ Force Closed
                          </span>
                        )}
                      </td>

                      {/* Orders */}
                      <td className="px-4 py-4 whitespace-nowrap text-center">
                        <span className="text-sm font-semibold text-slate-700">{orderCount}</span>
                        <p className="text-[10px] text-slate-400">order{orderCount !== 1 ? 's' : ''}</p>
                      </td>

                      {/* Taxable Amount */}
                      <td className="px-4 py-4 whitespace-nowrap text-right">
                        <p className="text-sm font-semibold text-slate-900">₹{(p.tradeNxtPrice || 0).toLocaleString('en-IN')}</p>
                        <p className="text-[10px] text-slate-400">excl. GST</p>
                      </td>

                      {/* GST */}
                      <td className="px-4 py-4 whitespace-nowrap text-right">
                        <p className="text-sm text-slate-600">₹{(p.gstAmount || 0).toLocaleString('en-IN')}</p>
                      </td>

                      {/* Total Due */}
                      <td className="px-4 py-4 whitespace-nowrap text-right">
                        <p className="text-sm font-bold text-slate-900">₹{(p.totalDue || 0).toLocaleString('en-IN')}</p>
                        <p className="text-[10px] text-slate-400">incl. GST</p>
                      </td>

                      {/* Due Date */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {p.dueDate ? (
                          <>
                            <p className={`text-sm ${isOverdue ? 'text-red-600 font-semibold' : 'text-slate-900'}`}>{fmt(p.dueDate)}</p>
                            {isOverdue && daysDiff > 0
                              ? <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">{daysDiff}d overdue</span>
                              : !isPaid && daysDiff < 0
                                ? <span className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${Math.abs(daysDiff) <= 7 ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>in {Math.abs(daysDiff)}d</span>
                                : isPaid && p.paidAt
                                  ? <p className="text-[10px] text-emerald-600 mt-0.5">Paid {fmt(p.paidAt)}</p>
                                  : null
                            }
                          </>
                        ) : <span className="text-xs text-slate-300">—</span>}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.badge}`}>
                          <StatusIcon className="w-3 h-3" />{cfg.label}
                        </span>
                        {isPaid && p.paymentReference && (
                          <p className="text-[10px] text-slate-400 mt-1 font-mono">{p.paymentReference}</p>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/payments/${p._id}`)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors whitespace-nowrap"
                          >
                            <Receipt className="w-3 h-3" /> Receipt
                          </button>
                          {!isPaid && (
                            <button
                              onClick={() => setPayConfirm({ id: p._id, amount: p.totalDue, invoiceNumber: p.consolidatedInvoiceId?.invoiceNumber })}
                              disabled={paying === p._id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 text-black rounded-xl hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 shadow-sm transition-all whitespace-nowrap"
                            >
                              <Lock className="w-3 h-3" />
                              {paying === p._id ? 'Processing…' : 'Pay Now'}
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer + Pagination */}
        {!loading && total > 0 && (
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
            <p className="text-xs text-slate-400 flex-shrink-0">
              Showing <span className="font-semibold text-slate-600">{((page - 1) * LIMIT) + 1}–{Math.min(page * LIMIT, total)}</span> of <span className="font-semibold text-slate-600">{total}</span> payment{total !== 1 ? 's' : ''}
            </p>
            <div className="flex items-center gap-3">
              <p className="text-xs text-slate-500 hidden sm:block">
                Outstanding: <span className="font-bold text-slate-900">₹{totalDue.toLocaleString('en-IN')}</span>
                <span className="mx-2 text-slate-300">·</span>
                Paid: <span className="font-bold text-emerald-700">₹{totalPaid.toLocaleString('en-IN')}</span>
              </p>
              {pages > 1 && (
                <div className="flex gap-1">
                  <button onClick={() => setPage(page - 1)} disabled={page === 1} className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Previous</button>
                  {Array.from({ length: pages }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1)
                    .reduce((acc: (number | string)[], p, i, arr) => {
                      if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push('…');
                      acc.push(p); return acc;
                    }, [])
                    .map((p, i) => p === '…'
                      ? <span key={`e${i}`} className="px-2 py-1.5 text-xs text-slate-400">…</span>
                      : <button key={p} onClick={() => setPage(p as number)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${page === p ? 'bg-primary text-white' : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-600'}`}>{p}</button>
                    )}
                  <button onClick={() => setPage(page + 1)} disabled={page === pages} className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Pay Now Confirmation Modal */}
      {payConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 animate-in zoom-in-95 fade-in duration-200"
            onClick={e => e.stopPropagation()}
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg mx-auto mb-4">
              <Lock className="w-4 h-4 text-white" />
            </div>
            <div className="text-center space-y-1 mb-6">
              <h3 className="text-lg font-bold text-slate-900">Confirm Payment</h3>
              {payConfirm.invoiceNumber && <p className="text-sm text-slate-500">{payConfirm.invoiceNumber}</p>}
              <p className="text-3xl font-bold text-slate-900 mt-3">
                ₹{payConfirm.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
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
                  <span className="font-semibold text-red-500">- ₹{payConfirm.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Balance After Payment</span>
                  <span className={`font-bold ${walletBalance - payConfirm.amount < 0 ? 'text-red-700' : 'text-emerald-800'}`}>
                    ₹{(walletBalance - payConfirm.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => setPayConfirm(null)}
                disabled={!!paying}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handlePay(payConfirm.id, payConfirm.amount)}
                disabled={!!paying}
                className="flex-1 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-black text-sm font-semibold hover:from-emerald-600 hover:to-teal-700 disabled:opacity-50 transition-all shadow-sm"
              >
                {paying ? 'Processing…' : 'Pay Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
