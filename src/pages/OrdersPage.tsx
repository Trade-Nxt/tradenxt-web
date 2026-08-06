import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Package, ShoppingCart, ChevronRight, Search, X,
  TrendingUp, Clock, CheckCircle2, XCircle, Truck,
  ArrowRight, FileText, RotateCcw, IndianRupee,
  CheckCircle, MessageSquare
} from 'lucide-react';
import { orderService } from '../services/orderService';
import { orderApprovalService } from '@/services/orderApprovalService';
import { useAuthStore } from '@/stores/authStore';
import { useCartStore } from '@/stores/cartStore';
import api from '@/services/api';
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
  placedBy?: { firstName: string; lastName: string; role?: string };
  parentOrderId?: string | null;
  assignedVendorName?: string;
  vendors?: { vendorName: string }[];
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
  const location = useLocation();
  const { isBranchUser, isMainAdmin } = useAuthStore();
  const user = useAuthStore(s => s.user);
  const isBranchAdmin = user?.role === 'branch_admin' || user?.userType === 'branch_admin';
  const [orders, setOrders] = useState<Order[]>([]);
  const [productImageMap, setProductImageMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchOrders = (silent = false) => {
    if (!silent) setLoading(true);
    orderService.getOrders()
      .then(r => {
        const allOrders = r.orders || [];
        setOrders(allOrders.filter((o: Order) => !o.parentOrderId));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
    // Fetch product image map once
    api.get('/catalog/products', { params: { limit: 10000 } })
      .then(r => {
        const map: Record<string, string> = {};
        (r.data.products || []).forEach((p: any) => {
          if (p._id && p.images?.[0]?.url) map[p._id] = p.images[0].url;
        });
        setProductImageMap(map);
      })
      .catch(() => {});
  }, []);

  // Always re-fetch when arriving at this page (catches back-navigation from detail page)
  useEffect(() => {
    fetchOrders(true);
  }, [location.key]);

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
      <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Loading requisitions…</p>
          </div>
        </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* ── PAGE HEADER ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Requisitions</h1>
          <p className="text-sm text-slate-500 mt-0.5">{orders.length} orders across all statuses</p>
        </div>
        <button
          onClick={() => navigate('/products')}
          className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
        >
          <ShoppingCart className="w-4 h-4" /> New Requisition
        </button>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-white rounded-2xl border border-slate-100 p-5 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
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
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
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
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
            {/* Column headers */}
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50">
              <div className="col-span-5 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Requisition</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Date</div>
              <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Amount</div>
              <div className="col-span-3 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Status</div>
            </div>

            <div className="space-y-4 p-4">
              {filteredOrders.map(order => {
                const cfg = STATUS_CONFIG[order.status.toLowerCase()] ?? STATUS_CONFIG['pending'];
                const StatusIcon = cfg.icon;
                return (
                  <div
                    key={order._id}
                    onClick={() => navigate(`/orders/${order._id}`)}
                    className="rounded-xl overflow-hidden hover:shadow-lg transition-shadow duration-200 cursor-pointer border border-slate-200 bg-white"
                  >
                    {/* Header bar */}
                    <div className={`border-b px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      cfg.bar === 'bg-emerald-500' ? 'bg-gradient-to-r from-emerald-50 to-white border-emerald-200' :
                      cfg.bar === 'bg-amber-400'   ? 'bg-gradient-to-r from-amber-50 to-white border-amber-200' :
                      cfg.bar === 'bg-red-400'     ? 'bg-gradient-to-r from-red-50 to-white border-red-200' :
                      cfg.bar === 'bg-indigo-500'  ? 'bg-gradient-to-r from-indigo-50 to-white border-indigo-200' :
                      cfg.bar === 'bg-sky-500'     ? 'bg-gradient-to-r from-sky-50 to-white border-sky-200' :
                      cfg.bar === 'bg-blue-500'    ? 'bg-gradient-to-r from-blue-50 to-white border-blue-200' :
                      'bg-gradient-to-r from-slate-50 to-white border-slate-200'
                    }`}>
                      <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs">
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Order Placed</p>
                          <p className="text-slate-700 font-medium">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Total</p>
                          <p className="text-slate-900 font-bold">
                            {isBranch ? '***' : (isBranchAdmin && order.orderType === 'adhoc') ? 'TBD' : order.totals?.grandTotal ? `₹${order.totals.grandTotal.toLocaleString('en-IN')}` : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Placed By</p>
                          <p className="text-slate-700 font-medium flex items-center gap-1.5">
                            {order.placedBy ? `${order.placedBy.firstName} ${order.placedBy.lastName}` : '—'}
                            {order.placedBy?.role && (
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                order.placedBy.role === 'branch_admin'
                                  ? 'bg-violet-100 text-violet-700'
                                  : 'bg-sky-100 text-sky-700'
                              }`}>
                                {order.placedBy.role === 'branch_admin' ? 'Branch Admin' : 'Central Admin'}
                              </span>
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 uppercase font-semibold">Status</p>
                          <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${cfg.badge.split('border')[0]}`}>
                            <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                            {cfg.label}
                          </span>
                        </div>
                        {order.orderType === 'adhoc' && (
                          <span className="text-[9px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded">AD-HOC</span>
                        )}
                        {(order.assignedVendorName || order.vendors?.[0]?.vendorName) && (
                          <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                            {order.assignedVendorName || order.vendors?.[0]?.vendorName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-slate-500 font-medium">{order.orderNumber}</span>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="p-5">
                      <div className="">
                        {order.items?.map((item: any, i: number) => (
                          <div key={i} className="flex flex-col sm:flex-row gap-4 py-1">
                            {/* Product Image */}
                            <div className="flex flex-col items-start flex-shrink-0">
                            <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
                              {(() => {
                                const imgUrl = item.productId?.images?.[0]?.url
                                  || productImageMap[item.productId?._id || item.productId];
                                return imgUrl
                                  ? <img src={imgUrl} alt={item.name} className="w-full h-full object-contain p-1" />
                                  : <Package className="w-12 h-12 text-slate-300" />;
                              })()}
                            </div>
                            {i === 0 && (
                              <p className="text-xs font-bold text-slate-700 mt-1.5 flex items-center gap-1">Order Details <ArrowRight className="w-3 h-3" /></p>
                            )}
                            </div>
                            {/* Item details */}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm sm:text-base font-bold text-slate-900">
                                {item.name || item.productId?.name || 'Product'}
                              </p>
                              {item.sku && <p className="text-sm text-slate-400">{item.sku}</p>}
                              <p className="text-sm text-slate-600">Qty: {item.quantity}{item.unitPrice && !isBranch ? ` · ₹${item.unitPrice.toLocaleString('en-IN')}/unit` : ''}</p>
                              <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                                {isBranch ? '***' : item.totalAmount ? `₹${item.totalAmount.toLocaleString('en-IN')}` : item.unitPrice ? `₹${(item.unitPrice * item.quantity).toLocaleString('en-IN')}` : ''}
                              </p>
                            </div>
                            {/* Right side - price breakdown + reorder (only on first item) */}
                            {i === 0 && (
                              <div className="flex-shrink-0 flex flex-col gap-2 w-full sm:w-44">
                                <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5 text-[11px]">
                                  <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>{isBranch ? '***' : `₹${((order.totals as any)?.subtotal || Math.round((order.totals?.grandTotal || 0) / 1.18)).toLocaleString('en-IN')}`}</span></div>
                                  <div className="flex justify-between text-slate-500 mt-0.5"><span>GST</span><span>{isBranch ? '***' : `₹${((order.totals as any)?.gstTotal || Math.round((order.totals?.grandTotal || 0) - (order.totals?.grandTotal || 0) / 1.18)).toLocaleString('en-IN')}`}</span></div>
                                  <div className="flex justify-between text-slate-900 font-bold mt-1 pt-1 border-t border-slate-200"><span>Total</span><span>{isBranch ? '***' : `₹${(order.totals?.grandTotal || 0).toLocaleString('en-IN')}`}</span></div>
                                </div>
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    try {
                                      const res = await api.get('/catalog/products', { params: { limit: 1000 } });
                                      const catalogProducts = res.data.products || [];
                                      const { addItem } = useCartStore.getState();
                                      let hasOutOfStock = false;
                                      (order.items || []).forEach((it: any) => {
                                        const productId = it.productId?._id || it.productId;
                                        const catalogProduct = catalogProducts.find((p: any) => p._id === productId);
                                        if (catalogProduct && !catalogProduct.inStock) { hasOutOfStock = true; return; }
                                        if (catalogProduct) {
                                          addItem(catalogProduct, it.quantity);
                                        }
                                      });
                                      if (hasOutOfStock) alert('Some items are out of stock and were skipped.');
                                      else navigate('/cart');
                                    } catch {
                                      alert('Failed to load product data. Please try again.');
                                    }
                                  }}
                                  className="w-full text-xs font-semibold border-2 border-slate-800 text-slate-800 hover:bg-slate-800 hover:text-white py-2 rounded-lg transition-all text-center"
                                >
                                  Reorder
                                </button>
                                {canApproveOrder(order) && (
                                  <div className="flex gap-1.5">
                                    <button onClick={e => { e.stopPropagation(); setSelectedOrder(order); setModal('approve'); }}
                                      className="flex-1 text-[10px] font-semibold py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors text-center">Approve</button>
                                    <button onClick={e => { e.stopPropagation(); setSelectedOrder(order); setModal('reject'); }}
                                      className="flex-1 text-[10px] font-semibold py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-center">Reject</button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Rejection reason */}
                      {isBranchUser() && order.rejectionReason && (
                        <div className="mt-3 flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                          <XCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-red-600">{order.rejectionReason}</p>
                        </div>
                      )}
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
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
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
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
