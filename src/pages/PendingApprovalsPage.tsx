import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, XCircle, Building2, Package, Clock,
  ChevronRight, User, AlertTriangle, Eye, X, MessageSquare,
  ShoppingBag, TrendingUp, Inbox, ClipboardList, Info
} from 'lucide-react';
import Header from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { orderApprovalService } from '@/services/orderApprovalService';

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
  const { isMainAdmin } = useAuthStore();
  const [orders, setOrders]               = useState<Order[]>([]);
  const [loading, setLoading]             = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modal, setModal]                 = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [targetPriceInput, setTargetPriceInput] = useState('');
  const [targetPriceError, setTargetPriceError] = useState('');
  const [processing, setProcessing]       = useState(false);
  const [toast, setToast]                 = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (!isMainAdmin()) { navigate('/home'); return; }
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
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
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
    const isAdhoc = selectedOrder.orderType === 'adhoc' || !!selectedOrder.adhocDetails;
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

  /* ── loading ── */
  if (loading) return (
    <div className="min-h-screen" style={{ background: PAGE_BG }}>
      <Header />
      <div className="flex items-center justify-center py-40">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading pending approvals…</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: PAGE_BG }}>
      <Header />

      {/* ── toast ── */}
      {toast && (
        <div className={`fixed top-4 right-4 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold transition-all ${
          toast.type === 'success'
            ? 'bg-emerald-600 text-white'
            : 'bg-red-500 text-white'
        }`}>
          {toast.type === 'success'
            ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
            : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
          {toast.msg}
        </div>
      )}

      {/* ── page header ── */}
      <div className="border-b" style={{ background: 'linear-gradient(135deg,hsl(220,30%,93%) 0%,hsl(250,24%,94%) 50%,hsl(260,22%,94%) 100%)', borderColor: CARD_BORDER }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                <button onClick={() => navigate('/home')} className="hover:text-primary transition-colors">Dashboard</button>
                <ChevronRight className="w-3 h-3" />
                <span className="text-slate-600 font-medium">Pending Approvals</span>
              </nav>
              <h1 className="text-xl font-bold text-slate-900">Pending Approvals</h1>
              <p className="text-slate-400 text-xs mt-0.5">Review and action orders awaiting your approval</p>
            </div>
            {/* live count badge */}
            {orders.length > 0 && (
              <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-xl">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-sm font-semibold text-amber-700">{orders.length} order{orders.length !== 1 ? 's' : ''} awaiting review</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

        {/* ── summary stats ── */}
        {orders.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Pending Orders',  value: orders.length,                          icon: Clock,       from: '#f59e0b', to: '#d97706' },
              { label: 'Total Value',     value: `₹${totalValue.toLocaleString()}`,       icon: TrendingUp,  from: '#0ea5e9', to: '#0284c7' },
              { label: 'Total Items',     value: totalItems,                              icon: ShoppingBag, from: '#8b5cf6', to: '#7c3aed' },
            ].map(s => (
              <div key={s.label} className="relative bg-white rounded-2xl overflow-hidden shadow-sm" style={{ border: `1px solid ${CARD_BORDER}` }}>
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

        {/* ── empty state ── */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm flex flex-col items-center justify-center py-20 px-6 text-center" style={{ border: `1px solid ${CARD_BORDER}` }}>
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-emerald-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">All caught up!</h3>
            <p className="text-slate-400 text-sm">No orders are pending approval right now.</p>
          </div>
        ) : (
          /* ── order cards ── */
          <div className="space-y-4">
            {orders.map((order, idx) => (
              <div
                key={order._id}
                className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-300"
                style={{ border: `1px solid ${CARD_BORDER}` }}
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
        const isAdhoc = selectedOrder.orderType === 'adhoc' || !!selectedOrder.adhocDetails;
        const confirmDisabled = processing || (isAdhoc && (!targetPriceInput || parseFloat(targetPriceInput) <= 0));
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" style={{ border: `1px solid ${CARD_BORDER}` }}>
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
                      This is your budget expectation. It will be forwarded to TradeNXT for final pricing.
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" style={{ border: `1px solid ${CARD_BORDER}` }}>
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
