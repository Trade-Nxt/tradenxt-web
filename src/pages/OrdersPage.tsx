import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package, ShoppingCart, ChevronRight, Search, X,
  TrendingUp, Clock, CheckCircle2, XCircle, Truck,
  ArrowRight, FileText, RotateCcw, IndianRupee,
  CheckCircle, MessageSquare
} from 'lucide-react';
import Header from '@/components/Header';
import { orderService } from '../services/orderService';
import { orderApprovalService } from '@/services/orderApprovalService';
import { useAuthStore } from '@/stores/authStore';
import { useNotification } from '@/hooks/useNotification';

interface Order {
  _id: string;
  orderNumber: string;
  orderType?: string;
  adhocDetails?: {
    quotedPrice?: number | null;
    targetPrice?: number | null;
  };
  createdAt: string;
  status: string;
  approvalStatus?: string;
  rejectionReason?: string;
  approvals?: { approverRole: string; status: string }[];
  totals: { grandTotal: number };
  items: any[];
  placedBy?: { firstName: string; lastName: string };
  parentOrderId?: string | null;
}

const STATUS_CONFIG: Record<string, {
  label: string; bar: string; badge: string; dot: string;
  icon: any; rowBg: string;
}> = {
  pending:          { label: 'Pending',    bar: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200',        dot: 'bg-amber-400',   icon: Clock,        rowBg: 'hover:bg-amber-50/40' },
  pending_approval: { label: 'Pending',    bar: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200',        dot: 'bg-amber-400',   icon: Clock,        rowBg: 'hover:bg-amber-50/40' },
  approved:         { label: 'Approved',   bar: 'bg-sky-500',     badge: 'bg-sky-50 text-sky-700 border-sky-200',              dot: 'bg-sky-500',     icon: CheckCircle2, rowBg: 'hover:bg-sky-50/40' },
  processing:       { label: 'Processing', bar: 'bg-blue-500',    badge: 'bg-blue-50 text-blue-700 border-blue-200',           dot: 'bg-blue-500',    icon: RotateCcw,    rowBg: 'hover:bg-blue-50/40' },
  shipped:          { label: 'Shipped',    bar: 'bg-indigo-500',  badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',     dot: 'bg-indigo-500',  icon: Truck,        rowBg: 'hover:bg-indigo-50/40' },
  delivered:        { label: 'Delivered',  bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',  dot: 'bg-emerald-500', icon: CheckCircle2, rowBg: 'hover:bg-emerald-50/40' },
  rejected:         { label: 'Rejected',   bar: 'bg-red-400',     badge: 'bg-red-50 text-red-700 border-red-200',              dot: 'bg-red-400',     icon: XCircle,      rowBg: 'hover:bg-red-50/40' },
  cancelled:        { label: 'Cancelled',  bar: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-600 border-slate-200',       dot: 'bg-slate-400',   icon: XCircle,      rowBg: 'hover:bg-slate-50' },
};

const FILTER_TABS = [
  { key: 'all',        label: 'All' },
  { key: 'pending',    label: 'Pending' },
  { key: 'approved',   label: 'Approved' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped',    label: 'Shipped' },
  { key: 'delivered',  label: 'Delivered' },
  { key: 'rejected',   label: 'Rejected' },
  { key: 'cancelled',  label: 'Cancelled' },
];

export default function OrdersPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isBranchUser, isMainAdmin } = useAuthStore();
  const user = useAuthStore(s => s.user);
  const isBranchAdmin = user?.role === 'branch_admin' || user?.userType === 'branch_admin';
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchOrders = () => {
    setLoading(true);
    orderService.getOrders()
      .then(r => {
        // Filter out child orders (split orders) — they show inside their parent
        const allOrders = r.orders || [];
        setOrders(allOrders.filter((o: Order) => !o.parentOrderId));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, []);

  const canApproveOrder = (order: Order) =>
    isMainAdmin() && order.approvalStatus === 'pending' &&
    order.approvals?.some(a => a.approverRole === 'central_admin' && a.status === 'pending');

  const closeModal = () => { setModal(null); setSelectedOrder(null); setRejectionReason(''); };

  const handleApprove = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      await orderApprovalService.approveOrder(selectedOrder._id);
      closeModal();
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to approve order');
    } finally { setProcessing(false); }
  };

  const handleReject = async () => {
    if (!selectedOrder || !rejectionReason.trim()) return;
    setProcessing(true);
    try {
      await orderApprovalService.rejectOrder(selectedOrder._id, rejectionReason);
      closeModal();
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to reject order');
    } finally { setProcessing(false); }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    orders.forEach(o => {
      const s = o.status.toLowerCase();
      c[s] = (c[s] || 0) + 1;
      if (s === 'pending_approval') c['pending'] = (c['pending'] || 0) + 1;
    });
    return c;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (filter !== 'all') {
      list = list.filter(o => {
        const s = o.status.toLowerCase();
        if (filter === 'pending') return s === 'pending' || s === 'pending_approval';
        return s === filter;
      });
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(o => o.orderNumber?.toLowerCase().includes(q));
    }
    return list;
  }, [orders, filter, search]);

  const isBranch = isBranchUser();
  const totalSpend  = orders
    .filter(o => !(o.orderType === 'adhoc' && isBranchAdmin))
    .reduce((s, o) => s + (o.totals?.grandTotal || 0), 0);
  const pending     = orders.filter(o => ['pending', 'pending_approval'].includes(o.status)).length;
  const inProgress  = orders.filter(o => ['approved', 'processing', 'shipped'].includes(o.status)).length;
  const deliveredCt = orders.filter(o => o.status === 'delivered').length;

  const kpis = [
    { label: 'Total Orders',   value: orders.length,                              sub: 'all time',         icon: Package,       gradient: 'from-sky-500 to-blue-600',      glow: 'shadow-sky-200' },
    { label: 'Total Spend',    value: isBranch ? '***' : `₹${totalSpend.toLocaleString('en-IN')}`,   sub: 'cumulative',       icon: IndianRupee,   gradient: 'from-emerald-500 to-teal-600',  glow: 'shadow-emerald-200' },
    { label: 'In Progress',    value: inProgress,                                 sub: 'active orders',    icon: RotateCcw,     gradient: 'from-violet-500 to-purple-600', glow: 'shadow-violet-200' },
    { label: 'Pending Review', value: pending,                                    sub: 'awaiting action',  icon: Clock,         gradient: 'from-amber-500 to-orange-500',  glow: 'shadow-amber-200' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Loading requisitions…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, hsl(220,45%,97%) 0%, hsl(267,30%,96%) 100%)' }}>
      <Header />

      {/* ── DARK HEADER ── */}
      <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(230,50%,8%) 60%, hsl(267,55%,16%) 100%)' }}>
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 pointer-events-none" style={{ background: 'radial-gradient(circle, hsl(199,89%,50%) 0%, transparent 70%)', transform: 'translate(30%,-50%)' }} />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-white/40 mb-2">
                <span className="hover:text-white/70 cursor-pointer transition-colors" onClick={() => navigate('/home')}>Home</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-white/60">Requisitions</span>
              </div>
              <h1 className="text-2xl font-bold text-white mb-1">My Requisitions</h1>
              <p className="text-white/40 text-sm">{orders.length} orders across all statuses</p>
            </div>
            <button
              onClick={() => navigate('/products')}
              className="flex-shrink-0 flex items-center gap-2 gradient-brand text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all mt-1"
            >
              <ShoppingCart className="w-4 h-4" /> New Requisition
            </button>
          </div>
        </div>
      </div>

      {/* ── FLOATING KPI CARDS (overlap the dark header) ── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10 mb-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(k => (
            <div key={k.label} className={`bg-white rounded-2xl border border-slate-200/80 p-4 shadow-lg ${k.glow}`}>
              <div className="flex items-start justify-between mb-3">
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
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 space-y-4">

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
                  }`}>
                    {counts[tab.key]}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="relative sm:w-56 flex-shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search order #…"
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

        {/* ── ORDERS ── */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="relative px-6 py-14 flex flex-col items-center text-center" style={{ background: 'linear-gradient(135deg, hsl(199,89%,97%) 0%, hsl(267,55%,97%) 100%)' }}>
              <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
                <Package className="w-8 h-8 text-white" />
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">
                {filter === 'all' ? 'No requisitions yet' : `No ${filter} requisitions`}
              </h3>
              <p className="text-slate-500 text-sm mb-6 max-w-xs">
                {filter === 'all'
                  ? 'Browse the catalog and place your first procurement order.'
                  : `You have no requisitions with "${filter}" status.`}
              </p>
              <div className="flex gap-3 flex-wrap justify-center">
                <button
                  onClick={() => navigate('/products')}
                  className="flex items-center gap-2 gradient-brand text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all"
                >
                  <ShoppingCart className="w-4 h-4" /> Browse Catalog
                </button>
                {filter !== 'all' && (
                  <button
                    onClick={() => setFilter('all')}
                    className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-all"
                  >
                    View All Orders
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50">
              <div className="col-span-5 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Requisition</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Date</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Amount</div>
              <div className="col-span-3 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Status</div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredOrders.map(order => {
                const cfg = STATUS_CONFIG[order.status.toLowerCase()] ?? STATUS_CONFIG['pending'];
                const StatusIcon = cfg.icon;
                return (
                  <div
                    key={order._id}
                    onClick={() => navigate(`/orders/${order._id}`)}
                    className={`group cursor-pointer transition-colors ${cfg.rowBg}`}
                  >
                    <div className="flex items-center sm:grid sm:grid-cols-12 sm:gap-4 px-6 py-4">

                      {/* Order info */}
                      <div className="flex items-center gap-3 sm:col-span-5 flex-1 min-w-0">
                        {/* coloured left bar */}
                        <div className={`w-1 h-12 rounded-full flex-shrink-0 ${cfg.bar}`} />
                        {/* icon */}
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br ${
                          cfg.bar === 'bg-emerald-500' ? 'from-emerald-50 to-teal-50' :
                          cfg.bar === 'bg-amber-400'   ? 'from-amber-50 to-orange-50' :
                          cfg.bar === 'bg-red-400'     ? 'from-red-50 to-rose-50' :
                          cfg.bar === 'bg-indigo-500'  ? 'from-indigo-50 to-blue-50' :
                          'from-slate-50 to-slate-100'
                        }`}>
                          <StatusIcon className={`w-4.5 h-4.5 ${
                            cfg.bar === 'bg-emerald-500' ? 'text-emerald-600' :
                            cfg.bar === 'bg-amber-400'   ? 'text-amber-600' :
                            cfg.bar === 'bg-red-400'     ? 'text-red-500' :
                            cfg.bar === 'bg-indigo-500'  ? 'text-indigo-600' :
                            cfg.bar === 'bg-sky-500'     ? 'text-sky-600' :
                            cfg.bar === 'bg-blue-500'    ? 'text-blue-600' :
                            'text-slate-500'
                          }`} style={{ width: '18px', height: '18px' }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{order.orderNumber}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                            <span className="sm:hidden"> · {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          </p>
                          {isBranchUser() && order.rejectionReason && (
                            <p className="text-xs text-red-500 truncate mt-0.5">↳ {order.rejectionReason}</p>
                          )}
                        </div>
                      </div>

                      {/* Date */}
                      <div className="hidden sm:block sm:col-span-2">
                        <p className="text-sm text-slate-700 font-medium">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(order.createdAt).toLocaleDateString('en-IN', { year: 'numeric' })}
                        </p>
                      </div>

                      {/* Amount */}
                      <div className="hidden sm:block sm:col-span-2">
                        {isBranch
                          ? <p className="text-sm font-bold text-slate-900">***</p>
                          : (isBranchAdmin && order.orderType === 'adhoc')
                            ? <p className="text-xs text-slate-400 italic">Price TBD</p>
                            : order.totals?.grandTotal
                              ? <p className="text-sm font-bold text-slate-900">₹{order.totals.grandTotal.toLocaleString('en-IN')}</p>
                              : <p className="text-xs text-slate-400">—</p>}
                      </div>

                      {/* Status + chevron */}
                      <div className="flex items-center justify-end gap-2 sm:col-span-3 flex-shrink-0">
                        <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border ${cfg.badge}`}>
                          <StatusIcon style={{ width: '12px', height: '12px' }} />
                          {cfg.label}
                        </span>
                        {/* Mobile status */}
                        <div className="sm:hidden text-right mr-1">
                          {order.totals?.grandTotal && (
                            isBranch
                              ? <p className="text-sm font-bold text-slate-900">***</p>
                              : (isBranchAdmin && order.orderType === 'adhoc')
                                ? <p className="text-xs text-slate-400 italic">Price TBD</p>
                                : <p className="text-sm font-bold text-slate-900">₹{order.totals.grandTotal.toLocaleString('en-IN')}</p>
                          )}
                          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                            <span className={cfg.badge.split(' ')[1]}>{cfg.label}</span>
                          </span>
                        </div>
                        {/* Approve/Reject for central admin */}
                        {canApproveOrder(order) && (
                          <div className="flex items-center gap-1 mr-1">
                            <button
                              onClick={e => { e.stopPropagation(); setSelectedOrder(order); setModal('approve'); }}
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                              title="Approve"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); setSelectedOrder(order); setModal('reject'); }}
                              className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-primary group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Showing <span className="font-semibold text-slate-600">{filteredOrders.length}</span> of <span className="font-semibold text-slate-600">{orders.length}</span> requisitions
              </p>
              <button
                onClick={() => navigate('/products')}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-700 transition-colors"
              >
                New Requisition <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Approve Modal */}
      {modal === 'approve' && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Approve Order</p>
                  <p className="text-xs text-slate-400">#{selectedOrder.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5">
                <p className="text-xs text-emerald-600 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-emerald-700">{isBranch ? '***' : `₹${selectedOrder.totals?.grandTotal?.toLocaleString()}`}</p>
              </div>
              <p className="text-sm text-slate-600">This will approve the order and move it forward for Main admin review.</p>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleApprove} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                {processing ? 'Approving…' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {modal === 'reject' && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Reject Order</p>
                  <p className="text-xs text-slate-400">#{selectedOrder.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-xs text-red-500 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-red-600">{isBranch ? '***' : `₹${selectedOrder.totals?.grandTotal?.toLocaleString()}`}</p>
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                  <MessageSquare className="w-3.5 h-3.5" /> Rejection Reason <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Explain why this order is being rejected…"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-red-300 focus:border-red-400 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleReject} disabled={processing || !rejectionReason.trim()} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                {processing ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
