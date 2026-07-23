import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, XCircle, Building2, Package, Clock,
  ChevronRight, User, AlertTriangle, Eye, X, MessageSquare,
  ShoppingBag, TrendingUp, Inbox, ClipboardList, Info, Filter
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { orderApprovalService } from '@/services/orderApprovalService';
import { useNotification } from '@/hooks/useNotification';

interface Order {
  _id: string;
  orderNumber: string;
  orderType?: string;
  adhocDetails?: {
    itemName: string;
    quantity: number;
    unit: string;
    targetPrice?: number | null;
    quotedPrice?: number | null;
    justification: string;
    urgency: 'normal' | 'urgent';
  };
  customerId: { companyName: string };
  placedBy: { firstName: string; lastName: string };
  branchId?: { branchName: string };
  totals: { grandTotal: number };
  items: any[];
  createdAt: string;
}

const PAGE_BG = 'linear-gradient(160deg, hsl(220,28%,95%) 0%, hsl(240,22%,96%) 40%, hsl(260,20%,96%) 70%, hsl(220,25%,95%) 100%)';
const CARD_BORDER = 'hsl(220,20%,88%)';

export default function PendingApprovalsPage() {
  const navigate = useNavigate();
  const { isMainAdmin, isCentralAdmin } = useAuthStore();
  const { notify, NotificationBanner } = useNotification();
  const [orders, setOrders]               = useState<Order[]>([]);
  const [loading, setLoading]             = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modal, setModal]                 = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [targetPriceInput, setTargetPriceInput] = useState('');
  const [targetPriceError, setTargetPriceError] = useState('');
  const [processing, setProcessing]       = useState(false);
  const [filterBranch, setFilterBranch]   = useState('all');
  const [filterType, setFilterType]       = useState('all');
  const [filterDate, setFilterDate]       = useState('all');

  useEffect(() => {
    if (!isCentralAdmin()) { navigate('/home'); return; }
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const data = await orderApprovalService.getPendingApprovals();
      setOrders(data.orders || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  const showToast = (msg: string, type: 'success' | 'error') => {
    if (type === 'success') notify.success(msg); else notify.error(msg);
  };

  const closeModal = () => {
    setModal(null);
    setSelectedOrder(null);
    setRejectionReason('');
    setTargetPriceInput('');
    setTargetPriceError('');
  };

  const handleApprove = async () => {
    if (!selectedOrder) return;

    // For adhoc orders, target price is mandatory
    // Check both orderType and adhocDetails presence as signal
    const isAdhoc = selectedOrder.orderType === 'adhoc';
    if (isAdhoc) {
      const val = parseFloat(targetPriceInput);
      if (!targetPriceInput || isNaN(val) || val <= 0) {
        setTargetPriceError('Target price is required and must be greater than 0');
        return;
      }
      setTargetPriceError('');
    }

    setProcessing(true);
    try {
      const targetPrice = isAdhoc ? parseFloat(targetPriceInput) : undefined;
      await orderApprovalService.approveOrder(selectedOrder._id, undefined, targetPrice);
      showToast(`Order #${selectedOrder.orderNumber} approved successfully`, 'success');
      closeModal();
      fetchOrders();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to approve order', 'error');
    } finally { setProcessing(false); }
  };

  const handleReject = async () => {
    if (!selectedOrder) return;
    if (!rejectionReason.trim()) { showToast('Please provide a rejection reason', 'error'); return; }
    setProcessing(true);
    try {
      await orderApprovalService.rejectOrder(selectedOrder._id, rejectionReason);
      showToast(`Order #${selectedOrder.orderNumber} rejected`, 'success');
      closeModal();
      fetchOrders();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to reject order', 'error');
    } finally { setProcessing(false); }
  };

  const totalValue = orders.reduce((s, o) => s + (o.totals?.grandTotal || 0), 0);
  const totalItems = orders.reduce((s, o) => s + (o.items?.length || 0), 0);

  // Extract unique branches for filter
  const branches = Array.from(new Set(orders.map(o => o.branchId?.branchName).filter(Boolean))) as string[];

  // Apply filters
  const filteredOrders = orders.filter(o => {
    if (filterBranch !== 'all' && o.branchId?.branchName !== filterBranch) return false;
    if (filterType !== 'all' && (filterType === 'adhoc' ? o.orderType !== 'adhoc' : o.orderType === 'adhoc')) return false;
    if (filterDate !== 'all') {
      const now = new Date();
      const created = new Date(o.createdAt);
      const diffDays = (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
      if (filterDate === 'today' && diffDays > 1) return false;
      if (filterDate === 'week' && diffDays > 7) return false;
      if (filterDate === 'month' && diffDays > 30) return false;
    }
    return true;
  });

  /* ── loading ── */
  if (loading) return (
    <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading pending approvals…</p>
        </div>
      </div>
  );

  return (
    <div className="space-y-5">
      {NotificationBanner}

      {/* ── page header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pending Approvals</h1>
          <p className="text-sm text-slate-500 mt-0.5">Review and action orders awaiting your approval</p>
        </div>
        {orders.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl animate-pulse">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span className="text-sm font-bold text-amber-700">{orders.length} pending</span>
          </div>
        )}
      </div>

      <div className="space-y-5">

        {/* ── summary stats ── */}
        {orders.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Pending Orders',  value: orders.length,                          icon: Clock,       from: '#f59e0b', to: '#d97706' },
              { label: 'Total Value',     value: `₹${totalValue.toLocaleString()}`,       icon: TrendingUp,  from: '#0ea5e9', to: '#0284c7' },
              { label: 'Total Items',     value: totalItems,                              icon: ShoppingBag, from: '#8b5cf6', to: '#7c3aed' },
            ].map(s => (
              <div key={s.label} className="relative bg-white rounded-2xl overflow-hidden shadow-md border border-slate-100 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300">
                <div className="h-1 w-full" style={{ background: `linear-gradient(90deg,${s.from},${s.to})` }} />
                <div className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `linear-gradient(135deg,${s.from},${s.to})` }}>
                    <s.icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-slate-900 leading-none">{s.value}</p>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mt-1">{s.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── filters ── */}
        <div className="flex flex-wrap gap-3 items-center bg-white border border-slate-100 rounded-2xl shadow-md p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Filter className="w-4 h-4" /> Filters:
          </div>
          <select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700 outline-none focus:ring-0 focus:border-primary cursor-pointer">
            <option value="all">All Branches</option>
            {branches.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700 outline-none focus:ring-0 focus:border-primary cursor-pointer">
            <option value="all">All Types</option>
            <option value="regular">Regular Orders</option>
            <option value="adhoc">Ad-Hoc Requests</option>
          </select>
          <select value={filterDate} onChange={e => setFilterDate(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white text-slate-700 outline-none focus:ring-0 focus:border-primary cursor-pointer">
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
          </select>
          {(filterBranch !== 'all' || filterType !== 'all' || filterDate !== 'all') && (
            <button onClick={() => { setFilterBranch('all'); setFilterType('all'); setFilterDate('all'); }}
              className="text-xs text-primary font-semibold hover:underline ml-auto">Clear filters</button>
          )}
          <span className="text-[10px] text-slate-400 ml-auto">{filteredOrders.length} of {orders.length} shown</span>
        </div>

        {/* ── empty state ── */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-md border border-slate-100 flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">All caught up!</h3>
            <p className="text-slate-400 text-sm">No orders are pending approval right now.</p>
          </div>
        ) : (
          /* ── order cards ── */
          <div className="space-y-4">
            {filteredOrders.map((order, idx) => (
              <div
                key={order._id}
                className="bg-white rounded-2xl shadow-md border border-slate-100 overflow-hidden hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
               
              >
                {/* amber top accent */}
                <div className="h-0.5 w-full" style={{ background: 'linear-gradient(90deg,#f59e0b,#fb923c)' }} />

                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">

                    {/* left — order info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                          <Package className="w-4.5 h-4.5 text-amber-500" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-base font-bold text-slate-900">Order #{order.orderNumber}</p>
                            {order.orderType === 'adhoc' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 border border-amber-300">
                                <ClipboardList className="w-3 h-3" />
                                Ad-Hoc Request
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        {/* pending badge */}
                        <span className="ml-auto sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          Pending
                        </span>
                      </div>

                      {/* metadata chips */}
                      <div className="flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          {order.customerId?.companyName || 'N/A'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {order.placedBy?.firstName} {order.placedBy?.lastName}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600">
                          <ShoppingBag className="w-3.5 h-3.5 text-slate-400" />
                          {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                        </span>
                        {order.branchId?.branchName && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-600">
                            <Building2 className="w-3.5 h-3.5" />
                            {order.branchId.branchName}
                          </span>
                        )}
                        {order.orderType === 'adhoc' && order.adhocDetails && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-700">
                            <ClipboardList className="w-3.5 h-3.5" />
                            {order.adhocDetails.itemName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* right — amount + badge */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-2xl font-extrabold text-slate-900 leading-none">₹{order.totals?.grandTotal?.toLocaleString()}</p>
                        <p className="text-xs text-slate-400 mt-0.5">Grand Total</p>
                      </div>
                      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 border border-amber-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                        Pending
                      </span>
                    </div>
                  </div>

                  {/* divider */}
                  <div className="my-4 border-t border-slate-100" />

                  {/* Items preview */}
                  {order.items && order.items.length > 0 && (
                    <div className="mb-4 bg-slate-50 rounded-xl p-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Items in this order</p>
                      <div className="space-y-1.5">
                        {order.items.slice(0, 3).map((item: any, i: number) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-slate-700 truncate flex-1 mr-2">{item.name || item.productId?.name || 'Item ' + (i+1)}</span>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className="text-slate-500">×{item.quantity}</span>
                              <span className="font-semibold text-slate-900">₹{(item.totalPrice || item.quantity * (item.unitPrice || 0)).toLocaleString('en-IN')}</span>
                            </div>
                          </div>
                        ))}
                        {order.items.length > 3 && (
                          <p className="text-[10px] text-slate-400">+{order.items.length - 3} more items</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Cost Breakdown */}
                  <div className="mb-4 bg-gradient-to-r from-sky-50 to-indigo-50 border border-sky-100 rounded-xl p-3">
                    <p className="text-[10px] font-bold text-sky-500 uppercase tracking-wider mb-2">Cost Breakdown</p>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-[10px] text-slate-500">Subtotal</p>
                        <p className="text-sm font-bold text-slate-900">₹{(order.totals?.grandTotal ? Math.round(order.totals.grandTotal / 1.18) : 0).toLocaleString('en-IN')}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">GST (18%)</p>
                        <p className="text-sm font-bold text-slate-900">₹{(order.totals?.grandTotal ? Math.round(order.totals.grandTotal - order.totals.grandTotal / 1.18) : 0).toLocaleString('en-IN')}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Grand Total</p>
                        <p className="text-sm font-extrabold text-sky-700">₹{(order.totals?.grandTotal || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  </div>

                  {/* action buttons */}
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      onClick={() => navigate(`/orders/${order._id}`)}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-all duration-150"
                    >
                      <Eye className="w-4 h-4" /> View Details
                    </button>
                    <button
                      onClick={() => { setSelectedOrder(order); setModal('approve'); }}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 shadow-sm"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
                    >
                      <CheckCircle className="w-4 h-4" /> Approve
                    </button>
                    <button
                      onClick={() => { setSelectedOrder(order); setModal('reject'); }}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-150 hover:opacity-90 shadow-sm"
                      style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════
          APPROVE MODAL
      ══════════════════════════════════════ */}
      {modal === 'approve' && selectedOrder && (() => {
        const isAdhoc = selectedOrder.orderType === 'adhoc';
        const confirmDisabled = processing || (isAdhoc && (!targetPriceInput || parseFloat(targetPriceInput) <= 0));
        return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* modal header */}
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
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* modal body */}
            <div className="px-6 py-5">
              {/* Order summary */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-emerald-600 font-medium">
                      {isAdhoc ? 'Item Requested' : 'Order Amount'}
                    </p>
                    {isAdhoc && selectedOrder.adhocDetails
                      ? <p className="text-base font-bold text-emerald-700">{selectedOrder.adhocDetails.itemName}</p>
                      : <p className="text-2xl font-extrabold text-emerald-700">₹{selectedOrder.totals?.grandTotal?.toLocaleString()}</p>
                    }
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-emerald-600 font-medium">Placed by</p>
                    <p className="text-sm font-semibold text-emerald-700">{selectedOrder.placedBy?.firstName} {selectedOrder.placedBy?.lastName}</p>
                    {isAdhoc && selectedOrder.adhocDetails && (
                      <p className="text-xs text-emerald-600 mt-0.5">
                        Qty: {selectedOrder.adhocDetails.quantity} {selectedOrder.adhocDetails.unit}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Target price input — adhoc orders only */}
              {isAdhoc && selectedOrder.adhocDetails && (
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">
                    Your Target Price / Unit (₹) <span className="text-red-400">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <div>
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={targetPriceInput}
                        onChange={e => { setTargetPriceInput(e.target.value); setTargetPriceError(''); }}
                        placeholder="0.00"
                        className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all ${
                          targetPriceError
                            ? 'border-red-300 bg-red-50 focus:ring-2 focus:ring-red-200'
                            : 'border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-300 focus:border-emerald-400'
                        }`}
                      />
                      {targetPriceError && <p className="text-xs text-red-500 mt-1">{targetPriceError}</p>}
                    </div>
                    <div className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 flex items-center select-none">
                      {targetPriceInput && parseFloat(targetPriceInput) > 0
                        ? `₹${(parseFloat(targetPriceInput) * selectedOrder.adhocDetails.quantity).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : <span className="text-slate-400 font-normal">Target Total</span>}
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                    <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-600">
                      This is your budget expectation. It will be forwarded to TradeNXT ™ for final pricing.
                    </p>
                  </div>
                </div>
              )}

              {!isAdhoc && (
                <p className="text-sm text-slate-600">
                  This will approve the order and notify the branch. The order will proceed to processing immediately.
                </p>
              )}
            </div>

            {/* modal footer */}
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={confirmDisabled}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}
              >
                {processing ? 'Approving…' : isAdhoc && (!targetPriceInput || parseFloat(targetPriceInput) <= 0) ? 'Enter Target Price to Approve' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ══════════════════════════════════════
          REJECT MODAL
      ══════════════════════════════════════ */}
      {modal === 'reject' && selectedOrder && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* modal header */}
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
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* modal body */}
            <div className="px-6 py-5 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-red-500 font-medium">Order Amount</p>
                    <p className="text-2xl font-extrabold text-red-600">₹{selectedOrder.totals?.grandTotal?.toLocaleString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-red-500 font-medium">Placed by</p>
                    <p className="text-sm font-semibold text-red-600">{selectedOrder.placedBy?.firstName} {selectedOrder.placedBy?.lastName}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                  <MessageSquare className="w-3.5 h-3.5" />
                  Rejection Reason <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Explain why this order is being rejected…"
                  rows={4}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 placeholder-slate-400 outline-none focus:ring-2 focus:ring-red-300 focus:border-red-400 resize-none transition-all"
                />
              </div>
            </div>

            {/* modal footer */}
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button onClick={handleReject} disabled={processing}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 shadow-sm"
                style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                {processing ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
