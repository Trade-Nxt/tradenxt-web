import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {  CheckCircle, XCircle, Clock, Package, Truck, ShoppingCart, ClipboardList, AlertCircle, DollarSign, ImagePlus, MessageSquare, X, FileText, Upload, Camera, Zap, User, ChevronDown, ChevronRight} from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';

import { orderService } from '../services/orderService';
import api from '@/services/api';
import { hsnService } from '@/services/hsnService';
import { orderApprovalService } from '@/services/orderApprovalService';
import { useAuthStore } from '@/stores/authStore';

interface OrderItem {
  productId: { _id: string; name: string; sku: string; images: string[] };
  name: string; sku: string; quantity: number;
  unitPrice: number; totalAmount: number; gstAmount: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  orderType?: string;
  adhocDetails?: {
    itemName: string; itemDescription: string;
    quantity: number; unit: string;
    estimatedPrice?: number | null;
    targetPrice?: number | null;
    quotedPrice?: number | null;
    referenceImageUrl?: string | null;
    justification: string;
    urgency: 'normal' | 'urgent';
    hsnCode?: string | null;
    hsnDescription?: string | null;
    gstPercentage?: number | null;
    gstAmount?: number | null;
    grandTotalWithGst?: number | null;
    quoteApprovalStatus?: 'pending' | 'approved' | 'rejected' | null;
    quoteRejectionReason?: string | null;
  };
  confirmedPriceSummary?: {
    itemName: string;
    hsnCode: string;
    hsnDescription: string;
    quotedPricePerUnit: number;
    gstPercentage: number;
    gstAmount: number;
    grandTotalWithGst: number;
    quantity: number;
  } | null;
  vendorRejections?: Array<{
    vendorId: any;
    vendorName: string;
    reason: string;
    details?: string;
    rejectedAt?: string;
  }>;
  routingStatus?: string;
  createdAt: string; status: string; approvalStatus?: string;
  approvals?: Array<{
    level: number; approverRole: string; status: string;
    comments?: string;
    approverId?: { firstName: string; lastName: string; role: string } | null;
  }>;
  placedBy?: { firstName: string; lastName: string; role?: string; userType?: string };
  approvedBy?: { firstName: string; lastName: string };
  approvedAt?: string; rejectionReason?: string;
  items: OrderItem[];
  deliveryDetails?: { address?: { street: string; city: string; state: string; pincode: string } };
  deliveryAddress?: { street: string; city: string; state: string; pincode: string };
  totals: { subtotal: number; gstTotal: number; grandTotal: number };
  billingAddress?: { addressLine1: string; addressLine2?: string; city: string; state: string; pincode: string; country: string };
  shippingAddress?: { addressLine1: string; addressLine2?: string; city: string; state: string; pincode: string; country: string };
  branchGstin?: string;
  gstTradeName?: string;
  deliveryProof?: { imageUrl: string; uploadedBy: string; uploadedAt: string };
  deliveryChallanId?: string;
  deliveryChallanNumber?: string;
  childOrderIds?: Array<{
    _id: string;
    orderNumber: string;
    status: string;
    assignedVendorName?: string;
    totals?: { grandTotal: number };
    items?: any[];
    createdAt?: string;
  }>;
  parentOrderId?: { _id: string; orderNumber: string };
  assignedVendorName?: string;
  vendors?: { vendorId: string; vendorName: string }[];
  routingStatus?: string;
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isBranchUser, isMainAdmin, user } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [quoteRejectMode, setQuoteRejectMode] = useState(false);
  const [quoteRejectReason, setQuoteRejectReason] = useState('');
  const [quoteProcessing, setQuoteProcessing] = useState(false);

  // HSN quote modal state
  const [qPrice, setQPrice] = useState('');
  const [hsnInput, setHsnInput] = useState('');
  const [hsnResults, setHsnResults] = useState<any[]>([]);
  const [hsnResolved, setHsnResolved] = useState<any>(null);
  const [hsnLoading, setHsnLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);

  const orderCreated = location.state?.orderCreated;

  const isBranchAdmin = isBranchUser();
  const isCentralAdmin = isMainAdmin();
  const isSuperAdmin = user?.role === 'super_admin';

  const refImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingRefImage, setUploadingRefImage] = useState(false);
  const [refImageError, setRefImageError] = useState('');

  // Vendor assignment state (super_admin only)
  const [eligibleVendors, setEligibleVendors] = useState<any[]>([]);
  const [vendorLoading, setVendorLoading] = useState(false);
  const [vendorAssignments, setVendorAssignments] = useState<Record<string, string>>({});
  const [assigning, setAssigning] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState('');
  const [assignError, setAssignError] = useState('');

  // Delivery proof upload state
  const deliveryProofInputRef = useRef<HTMLInputElement>(null);
  const [selectedProofImage, setSelectedProofImage] = useState<File | null>(null);
  const [proofImagePreview, setProofImagePreview] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [id]);

  useEffect(() => {
    if (order && isSuperAdmin && order.orderType !== 'adhoc' && order.approvalStatus === 'approved' && order.routingStatus !== 'assigned' && order.items?.length > 0) {
      setVendorLoading(true);
      orderService.getEligibleVendors(id!)
        .then(res => setEligibleVendors(res.data || []))
        .catch(() => {})
        .finally(() => setVendorLoading(false));
    }
  }, [order?._id, order?.routingStatus, order?.approvalStatus, isSuperAdmin]);

  const handleAutoAssign = async () => {
    setAssigning(true); setAssignError(''); setAssignSuccess('');
    try {
      const res = await orderService.autoAssignVendor(id!);
      if (res.success) {
        navigate('/orders');
      } else {
        setAssignError(res.error || res.message || 'Auto-assignment failed');
        setAssigning(false);
      }
    } catch (e: any) {
      setAssignError(e.response?.data?.error || 'Auto-assignment failed');
      setAssigning(false);
    }
  };

  const handleConfirmAssignment = async () => {
    if (!order) return;
    const entries = Object.entries(vendorAssignments).filter(([, v]) => v);
    if (entries.length === 0) { setAssignError('Please select at least one vendor'); return; }
    setAssigning(true); setAssignError(''); setAssignSuccess('');
    try {
      const grouped: Record<string, string[]> = {};
      for (const [itemId, vendorId] of entries) {
        if (!grouped[vendorId]) grouped[vendorId] = [];
        grouped[vendorId].push(itemId);
      }
      const assignments = Object.entries(grouped).map(([vendorId, itemIds]) => ({ vendorId, itemIds }));
      let vendorName = '';
      if (assignments.length === 1) {
        await orderService.manualAssignVendor(id!, assignments[0].vendorId, assignments[0].itemIds);
        vendorName = eligibleVendors.find(v => v.vendorId === assignments[0].vendorId)?.companyName || '';
      } else {
        await orderService.splitOrder(id!, assignments);
      }
      setAssignSuccess('Vendor(s) assigned successfully');
      navigate('/orders');
    } catch (e: any) {
      setAssignError(e.response?.data?.error || 'Assignment failed');
    } finally { setAssigning(false); }
  };

  const fetchOrder = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await orderService.getOrderById(id!);
      setOrder(response.order);
      // Fetch recommended products
      try {
        const prodRes = await api.get('/catalog/products', { params: { limit: 10 } });
        setRecommendedProducts((prodRes.data.products || []).slice(0, 8));
      } catch { /* silent */ }
    } catch (err) {
      console.error('Failed to fetch order:', err);
    } finally {
      setLoading(false);
    }
  };

  const getOrderStatusSteps = () => {
    const isAdhocOrder = order?.orderType === 'adhoc';
    const steps = isAdhocOrder
      ? [
          { key: 'pending_approval',       label: 'Pending',      icon: ShoppingCart },
          { key: 'approved',               label: 'Approved',     icon: CheckCircle  },
          { key: 'pending_quote_approval', label: 'Quote Review', icon: DollarSign   },
          { key: 'processing',             label: 'Processing',   icon: Clock        },
          { key: 'shipped',                label: 'Shipped',      icon: Truck        },
          { key: 'delivered',              label: 'Delivered',    icon: Package      },
        ]
      : [
          { key: 'pending_approval', label: 'Pending',    icon: ShoppingCart },
          { key: 'approved',         label: 'Approved',   icon: CheckCircle  },
          { key: 'processing',       label: 'Processing', icon: Clock        },
          { key: 'shipped',          label: 'Shipped',    icon: Truck        },
          { key: 'delivered',        label: 'Delivered',  icon: Package      },
        ];
    const statusOrder = steps.map(s => s.key);
    let currentStatus = order?.status || 'pending_approval';
    if (currentStatus === 'draft') currentStatus = 'pending_approval';
    if (currentStatus === 'quote_rejected') currentStatus = 'pending_quote_approval';
    const currentIndex = statusOrder.indexOf(currentStatus);
    return steps.map((step, index) => ({
      ...step,
      completed: index <= currentIndex,
      current:   index === currentIndex,
    }));
  };



  const canApproveOrder = () =>
    isMainAdmin() && order?.approvalStatus === 'pending' &&
    order?.approvals?.some(a => a.approverRole === 'central_admin' && a.status === 'pending');

  const closeModal = () => { setModal(null); setRejectionReason(''); };

  const handleApproveQuote = async () => {
    if (!order) return;
    setQuoteProcessing(true);
    try {
      await orderService.approveQuote(order._id, { approved: true });
      await fetchOrder();
    } catch (err: any) { alert(err.response?.data?.error || 'Failed to approve quote'); }
    finally { setQuoteProcessing(false); }
  };

  const handleRejectQuote = async () => {
    if (!order || quoteRejectReason.trim().length < 10) return;
    setQuoteProcessing(true);
    try {
      await orderService.approveQuote(order._id, { approved: false, rejectionReason: quoteRejectReason.trim() });
      setQuoteRejectMode(false); setQuoteRejectReason('');
      await fetchOrder();
    } catch (err: any) { alert(err.response?.data?.error || 'Failed to reject quote'); }
    finally { setQuoteProcessing(false); }
  };

  const handleHsnSearch = async (val: string) => {
    setHsnInput(val); setHsnResolved(null); setHsnResults([]);
    if (val.length < 2) return;
    setHsnLoading(true);
    try {
      if (/^\d{8}$/.test(val)) {
        const res = await hsnService.lookupHSN(val);
        if (res.success && res.data) { setHsnResolved(res.data); setHsnResults([]); }
      } else {
        const res = await hsnService.searchHSN(val);
        if (res.success) setHsnResults(res.data || []);
      }
    } catch {}
    finally { setHsnLoading(false); }
  };

  const handleSubmitQuote = async () => {
    const price = parseFloat(qPrice);
    if (isNaN(price) || price <= 0) { setQuoteError('Enter a valid price'); return; }
    if (!hsnResolved) { setQuoteError('Select a valid HSN code'); return; }
    setQuoteError(''); setQuoteSubmitting(true);
    try {
      await orderService.submitQuotePrice(order!._id, { quotedPrice: price, hsnCode: hsnResolved.hsnCode });
      setShowQuoteModal(false); setQPrice(''); setHsnInput(''); setHsnResolved(null);
      await fetchOrder();
    } catch (err: any) { setQuoteError(err.response?.data?.error || err.response?.data?.message || 'Failed to submit quote'); }
    finally { setQuoteSubmitting(false); }
  };

  const handleApproveOrder = async () => {
    if (!order) return;
    setProcessing(true);
    try {
      await orderApprovalService.approveOrder(order._id);
      closeModal();
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to approve order');
    } finally { setProcessing(false); }
  };

  const handleRejectOrder = async () => {
    if (!order || !rejectionReason.trim()) return;
    setProcessing(true);
    try {
      await orderApprovalService.rejectOrder(order._id, rejectionReason);
      closeModal();
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to reject order');
    } finally { setProcessing(false); }
  };

  const handleRefImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setRefImageError('Only image files allowed'); return; }
    if (file.size > 5 * 1024 * 1024) { setRefImageError('Image must be under 5MB'); return; }
    setRefImageError('');
    setUploadingRefImage(true);
    try {
      await orderService.uploadAdhocImage(order!._id, file);
      await fetchOrder();
    } catch (err: any) {
      setRefImageError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploadingRefImage(false);
      if (refImageInputRef.current) refImageInputRef.current.value = '';
    }
  };

  if (loading) return (
    <div>
<div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Loading order details...</p>
        </div>
      </div>
    </div>
  );

  if (!order) return (
    <div>
<div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="text-red-600 mb-4">Order not found</div>
          <button onClick={() => navigate('/orders')} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium">
            Back to Orders
          </button>
        </div>
      </div>
    </div>
  );

  const isAdhoc = order.orderType === 'adhoc';
  const ad       = order.adhocDetails;

  // Price visibility: branch_admin never sees any price on adhoc orders
  const canSeePrice = !isBranchAdmin;  

  return (
    <div>
<div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">

        {orderCreated && (
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-4">
            <h2 className="text-lg font-semibold mb-1">Order Placed Successfully!</h2>
            <p className="text-sm">Your order has been received and is being processed.</p>
          </div>
        )}

        <button onClick={() => navigate('/orders', {
          state: order?.routingStatus === 'assigned' ? {
            orderPatch: {
              id: order._id,
              status: order.status,
              approvalStatus: order.approvalStatus,
              routingStatus: order.routingStatus,
              assignedVendorName: order.assignedVendorName || order.vendors?.[0]?.vendorName
            }
          } : undefined
        })} className="flex items-center gap-2 text-slate-500 hover:text-slate-700 mb-4 text-sm font-medium transition-colors">
          ← Back to Orders
        </button>

        {/* ── Amazon-style Order Header ── */}
        <div className="bg-white rounded-xl overflow-hidden mb-5">
          <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-100 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-8 text-xs">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Order Placed</p>
                <p className="text-slate-800 font-bold">{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Total</p>
                <p className="text-slate-900 font-bold text-base">{isBranchUser() ? '***' : `\u20b9${(order.totals?.grandTotal || 0).toLocaleString('en-IN')}`}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Ship To</p>
                <p className="text-slate-700 font-medium">{order.shippingAddress?.city || order.billingAddress?.city || '\u2014'}, {order.shippingAddress?.state || order.billingAddress?.state || ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="text-slate-400">Order # {order.orderNumber}</span>
              {(order as any).invoiceId && (
                <button onClick={() => navigate(`/invoices/${(order as any).invoiceId}`)} className="text-primary font-semibold hover:underline">View Invoice</button>
              )}
            </div>
          </div>
        </div>

        {/* ── BILL TO / SHIP TO ── */}
        {order.billingAddress?.addressLine1 && (
          <div className="bg-white rounded-xl p-4 ">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Bill To */}
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Bill To</p>
                {order.gstTradeName && <p className="text-sm font-semibold text-slate-900">{order.gstTradeName}</p>}
                {order.branchGstin && <p className="text-xs text-slate-500 mb-1">GSTIN: {order.branchGstin}</p>}
                <p className="text-sm text-slate-700">{order.billingAddress.addressLine1}</p>
                {order.billingAddress.addressLine2 && <p className="text-sm text-slate-700">{order.billingAddress.addressLine2}</p>}
                <p className="text-sm text-slate-700">
                  {order.billingAddress.city}, {order.billingAddress.state} – {order.billingAddress.pincode}
                </p>
                <p className="text-sm text-slate-500">{order.billingAddress.country}</p>
              </div>
              {/* Ship To */}
              <div className="sm:border-l sm:border-slate-100 sm:pl-6">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Ship To</p>
                {order.shippingAddress?.addressLine1 ? (
                  <>
                    <p className="text-sm text-slate-700">{order.shippingAddress.addressLine1}</p>
                    {order.shippingAddress.addressLine2 && <p className="text-sm text-slate-700">{order.shippingAddress.addressLine2}</p>}
                    <p className="text-sm text-slate-700">
                      {order.shippingAddress.city}, {order.shippingAddress.state} – {order.shippingAddress.pincode}
                    </p>
                    <p className="text-sm text-slate-500">{order.shippingAddress.country}</p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400 italic">Same as billing address</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── header card ── */}
        <div className="bg-white rounded-xl p-4 ">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold text-slate-900">Order #{order.orderNumber}</h1>
                {isAdhoc && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-300">
                    <ClipboardList className="w-3.5 h-3.5" /> Ad-Hoc Request
                  </span>
                )}
              </div>
              <p className="text-slate-600">
                Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
                })}
              </p>
            </div>
            <StatusBadge status={order.status as any} size="md" />
          </div>

          {/* Super admin: Submit Quote button */}
          {isSuperAdmin && isAdhoc && (order.status === 'approved' || order.status === 'quote_rejected') && ad?.quoteApprovalStatus !== 'approved' && (
            <div className="mt-4">
              <button onClick={() => setShowQuoteModal(true)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-white shadow-sm flex items-center gap-2 hover:opacity-90"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                <DollarSign className="w-4 h-4" />
                {order.status === 'quote_rejected' ? 'Revise & Resubmit Quote' : 'Submit Price Quote'}
              </button>
              {order.status === 'quote_rejected' && ad?.quoteRejectionReason && (
                <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-700 text-sm">Quote Rejected by Central Admin</p>
                    <p className="text-sm text-red-600 mt-1">Reason: {ad.quoteRejectionReason}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Central admin: Quote Review Panel */}
          {isCentralAdmin && isAdhoc && order.status === 'pending_quote_approval' && ad && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
                <p className="text-sm font-bold text-purple-800 mb-3 flex items-center gap-2">
                  <DollarSign className="w-4 h-4" /> Quote Review Required
                </p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    { label: 'HSN Code', value: `${ad.hsnCode}` },
                    { label: 'HSN Item', value: ad.hsnDescription || '—' },
                    { label: 'Quoted Price', value: `₹${ad.quotedPrice?.toLocaleString('en-IN')} / ${ad.unit}` },
                    { label: `GST (${ad.gstPercentage}%)`, value: `₹${ad.gstAmount?.toLocaleString('en-IN')}` },
                    { label: 'Grand Total', value: `₹${ad.grandTotalWithGst?.toLocaleString('en-IN')}` },
                    { label: 'Quantity', value: `${ad.quantity} ${ad.unit}` },
                  ].map(f => (
                    <div key={f.label} className="bg-white rounded-lg p-3 border border-purple-100">
                      <p className="text-xs text-slate-500 uppercase tracking-wide">{f.label}</p>
                      <p className="text-sm font-bold text-slate-900">{f.value}</p>
                    </div>
                  ))}
                </div>
                {!quoteRejectMode ? (
                  <div className="flex gap-3">
                    <button onClick={handleApproveQuote} disabled={quoteProcessing}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                      {quoteProcessing ? 'Processing…' : <><CheckCircle className="w-4 h-4" /> Approve Quote</>}
                    </button>
                    <button onClick={() => setQuoteRejectMode(true)} disabled={quoteProcessing}
                      className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                      <XCircle className="w-4 h-4" /> Reject Quote
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <textarea value={quoteRejectReason} onChange={e => setQuoteRejectReason(e.target.value)}
                      placeholder="Reason for rejecting this quote (min 10 characters)…" rows={3}
                      className="w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-red-300 resize-none" />
                    <div className="flex gap-3">
                      <button onClick={() => { setQuoteRejectMode(false); setQuoteRejectReason(''); }} disabled={quoteProcessing}
                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
                      <button onClick={handleRejectQuote} disabled={quoteProcessing || quoteRejectReason.trim().length < 10}
                        className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm"
                        style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                        {quoteProcessing ? 'Rejecting…' : 'Confirm Reject'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Central admin: quote_rejected banner */}
          {isCentralAdmin && isAdhoc && order.status === 'quote_rejected' && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
                <Clock className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-orange-700">You rejected this quote</p>
                  <p className="text-sm text-orange-600 mt-1">Waiting for super admin to revise and resubmit.</p>
                </div>
              </div>
            </div>
          )}

          {/* Approval/Reject buttons for central admin */}
          {canApproveOrder() && (
            <div className="mt-4 flex gap-2 flex-wrap">
              <button
                onClick={() => setModal('approve')}
                className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded text-sm hover:bg-emerald-200 font-medium flex items-center gap-1"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                onClick={() => setModal('reject')}
                className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 font-medium flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </div>
          )}

          {/* Approval Status */}
          {isBranchUser() && order.approvalStatus && order.approvalStatus !== 'not_required' && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              {order.approvalStatus === 'pending' && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start gap-3">
                  <Clock className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-orange-700">Pending Approval</p>
                    <p className="text-sm text-orange-600 mt-1">Your order is awaiting approval from the main admin.</p>
                  </div>
                </div>
              )}
              {order.approvalStatus === 'approved' && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-green-700">Order Approved</p>
                    <p className="text-sm text-green-600 mt-1">
                      Approved by {order.approvedBy?.firstName} {order.approvedBy?.lastName}
                      {order.approvedAt && ` on ${new Date(order.approvedAt).toLocaleDateString()}`}
                    </p>
                  </div>
                </div>
              )}
              {order.approvalStatus === 'rejected' && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-red-700">Order Rejected</p>
                    {order.rejectionReason && <p className="text-sm text-red-600 mt-1">Reason: {order.rejectionReason}</p>}
                    {order.approvedBy && (
                      <p className="text-xs text-red-600 mt-1">
                        Rejected by {order.approvedBy.firstName} {order.approvedBy.lastName}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Approval chain */}
          {order.approvals && order.approvals.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-200">
              <p className="text-sm font-semibold text-slate-700 mb-3">Approval Chain</p>
              <div className="space-y-2">
                {order.approvals.map((a, i) => {
                  const isAutoApproved = a.status === 'approved' && !a.approverId && isAdhoc;
                  return (
                    <div key={i} className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-sm ${
                      a.status === 'approved' ? 'bg-green-50 border-green-200'
                        : a.status === 'rejected' ? 'bg-red-50 border-red-200'
                        : 'bg-orange-50 border-orange-200'
                    }`}>
                      {a.status === 'approved'
                        ? <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                        : a.status === 'rejected'
                        ? <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        : <Clock className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold capitalize" style={{
                          color: a.status === 'approved' ? '#15803d' : a.status === 'rejected' ? '#dc2626' : '#b45309'
                        }}>
                          Level {a.level} — {a.approverRole.replace('_', ' ')}
                        </p>
                        {isAutoApproved
                          ? <p className="text-xs text-green-600 mt-0.5">Auto-approved — requested by Central Admin</p>
                          : a.comments ? <p className="text-xs text-slate-600 mt-0.5">{a.comments}</p>
                          : null}
                      </div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                        a.status === 'approved' ? 'bg-green-100 text-green-700'
                          : a.status === 'rejected' ? 'bg-red-100 text-red-600'
                          : 'bg-orange-100 text-orange-700'
                      }`}>{a.status}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className={`grid grid-cols-1 ${order.totals ? 'lg:grid-cols-3' : ''} gap-4`}>
          <div className={`${order.totals ? 'lg:col-span-2' : ''} space-y-6`}>
            {/* Order Tracking - Horizontal */}
            <div className="bg-white rounded-xl p-5">
              <p className="text-sm font-bold text-gray-900 uppercase tracking-widest mb-4">Order Tracking</p>
              <div className="relative flex justify-between">
                {/* Lines between steps */}
                <div className="absolute top-[19px] left-[22px] right-[22px] flex items-center" style={{ zIndex: 0 }}>
                  {getOrderStatusSteps().map((step, index) => {
                    const steps = getOrderStatusSteps();
                    if (index === steps.length - 1) return null;
                    const nextCompleted = steps[index + 1].completed;
                    if (step.current && !nextCompleted) {
                      return (
                        <div key={index} className="flex-1 flex items-center">
                          <div className="w-1/2 h-[6px] bg-emerald-400 rounded-full" />
                          <div className="w-1/2 border-t-[3px] border-dashed border-gray-300" />
                        </div>
                      );
                    }
                    return (
                      <div key={index} className={`flex-1 ${
                        nextCompleted ? 'h-[6px] bg-emerald-400 rounded-full' : 'border-t-[3px] border-dashed border-gray-300'
                      }`} />
                    );
                  })}
                </div>
                {getOrderStatusSteps().map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.key} className="flex flex-col items-center relative z-10">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                        step.current ? 'bg-emerald-500 ring-[5px] ring-emerald-100'
                          : step.completed ? 'bg-emerald-500'
                          : 'bg-gray-100'
                      }`}>
                        <Icon className="w-[22px] h-[22px] text-black" strokeWidth={2.5} />
                      </div>
                      <p className={`text-[10px] font-semibold mt-1.5 text-center capitalize ${step.completed || step.current ? 'text-emerald-600' : 'text-gray-400'}`}>
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Vendor Rejection Alert */}
            {order.vendorRejections && order.vendorRejections.length > 0 && (
              <div className="bg-white rounded-lg border border-red-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <h2 className="text-lg font-bold text-red-700">Vendor Rejection(s)</h2>
                </div>
                <div className="space-y-3">
                  {order.vendorRejections.map((rej, i) => (
                    <div key={i} className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                      <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{rej.vendorName} rejected this order</p>
                        <p className="text-xs text-slate-600 mt-0.5">Reason: {rej.reason}{rej.details ? ` — ${rej.details}` : ''}</p>
                        {rej.rejectedAt && <p className="text-xs text-slate-400 mt-1">{new Date(rej.rejectedAt).toLocaleString('en-IN')}</p>}
                      </div>
                    </div>
                  ))}
                  {order.routingStatus === 'pending' && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-medium">
                      ⚠️ Awaiting vendor re-selection by admin.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Branch admin: Confirmed Price Summary */}
            {isBranchAdmin && isAdhoc && order.confirmedPriceSummary && (
              <div className="bg-white rounded-lg border border-emerald-200 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <h2 className="text-base font-bold text-slate-900">Confirmed Order Summary</h2>
                  <span className="ml-auto text-xs font-bold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">Confirmed ✅</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { label: 'Item', value: order.confirmedPriceSummary.itemName },
                    { label: 'HSN Code', value: order.confirmedPriceSummary.hsnCode },
                    { label: 'HSN Item', value: order.confirmedPriceSummary.hsnDescription },
                    { label: 'Quoted Price', value: `₹${order.confirmedPriceSummary.quotedPricePerUnit.toLocaleString('en-IN')} / unit` },
                    { label: `GST (${order.confirmedPriceSummary.gstPercentage}%)`, value: `₹${order.confirmedPriceSummary.gstAmount.toLocaleString('en-IN')}` },
                    { label: 'Quantity', value: `${order.confirmedPriceSummary.quantity}` },
                  ].map(f => (
                    <div key={f.label} className="bg-slate-50 rounded-xl p-3.5">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{f.label}</p>
                      <p className="text-sm font-semibold text-slate-900">{f.value}</p>
                    </div>
                  ))}
                  <div className="bg-emerald-50 rounded-xl p-3.5 border border-emerald-200 sm:col-span-2">
                    <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Grand Total</p>
                    <p className="text-lg font-extrabold text-emerald-700">₹{order.confirmedPriceSummary.grandTotalWithGst.toLocaleString('en-IN')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Vendor Assignment Panel — super_admin, catalogue orders approved but not yet assigned */}
            {isSuperAdmin && !isAdhoc && order.approvalStatus === 'approved' && order.routingStatus !== 'assigned' && (
              <div className="bg-white rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-slate-400" />
                    <h2 className="font-semibold text-slate-900">Assign Vendor</h2>
                  </div>
                  <button
                    onClick={handleAutoAssign}
                    disabled={assigning || vendorLoading}
                    className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white transition-colors disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {assigning ? 'Assigning…' : 'Auto-Assign Best Vendor'}
                  </button>
                </div>
                <div className="p-5">
                  {assignSuccess && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-sm">{assignSuccess}</div>}
                  {assignError && <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{assignError}</div>}
                  {vendorLoading ? (
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      Loading eligible vendors…
                    </div>
                  ) : eligibleVendors.length === 0 ? (
                    <p className="text-sm text-slate-400 italic">No eligible vendors found for this order.</p>
                  ) : (
                    <div className="space-y-3">
                      {order.items.map((item: any, idx: number) => {
                        const itemId = item._id?.toString() || String(idx);
                        return (
                          <div key={itemId} className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                              {item.sku && <p className="text-xs text-slate-400">SKU: {item.sku}</p>}
                              <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                            </div>
                            <div className="relative min-w-[200px]">
                              <select
                                value={vendorAssignments[itemId] || ''}
                                onChange={e => setVendorAssignments(prev => ({ ...prev, [itemId]: e.target.value }))}
                                className="w-full appearance-none border border-slate-200 rounded-lg px-3 py-2 pr-8 text-sm bg-white focus:ring-2 focus:ring-blue-500"
                              >
                                <option value="">Select vendor…</option>
                                {eligibleVendors.map((v: any) => (
                                  <option key={v.vendorId} value={v.vendorId}>
                                    {v.companyName} — Score: {v.scores?.total ?? '—'}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>
                        );
                      })}
                      <div className="pt-2">
                        <button
                          onClick={handleConfirmAssignment}
                          disabled={assigning || Object.values(vendorAssignments).every(v => !v)}
                          className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                        >
                          {assigning ? 'Saving…' : 'Confirm Vendor Assignment'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Split Orders (child orders) */}
            {order.childOrderIds && order.childOrderIds.length > 0 && (
              <div className="bg-white rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                    <Package className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">Split Orders</h2>
                    <p className="text-xs text-slate-400">This order has been split across {order.childOrderIds.length} vendor(s)</p>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  {order.childOrderIds.map((child) => {
                    const childStatus = child.status || 'pending';
                    const statusColors: Record<string, string> = {
                      approved: 'bg-sky-50 text-sky-700 border-sky-200',
                      processing: 'bg-blue-50 text-blue-700 border-blue-200',
                      shipped: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                      delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    };
                    const badgeClass = statusColors[childStatus] || 'bg-slate-100 text-slate-600 border-slate-200';
                    return (
                      <div
                        key={child._id}
                        onClick={() => navigate(`/orders/${child._id}`)}
                        className="flex items-center gap-4 bg-slate-50 hover:bg-slate-100 rounded-xl px-5 py-4 cursor-pointer transition-colors border border-slate-100"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-slate-900">{child.orderNumber}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Vendor: <span className="font-medium text-slate-700">{child.assignedVendorName || 'Unassigned'}</span>
                            {child.items && <> · {child.items.length} item(s)</>}
                          </p>
                        </div>
                        <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full border capitalize ${badgeClass}`}>
                          {childStatus}
                        </span>
                        {child.totals?.grandTotal && !isBranchAdmin && (
                          <span className="text-sm font-bold text-slate-900">₹{child.totals.grandTotal.toLocaleString('en-IN')}</span>
                        )}
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Parent Order Link */}
            {order.parentOrderId && (
              <div
                onClick={() => navigate(`/orders/${order.parentOrderId!._id}`)}
                className="bg-white rounded-lg border border-blue-200 p-4 flex items-center gap-3 cursor-pointer hover:bg-blue-50/50 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                  <Package className="w-4 h-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-slate-500">This is a split from</p>
                  <p className="text-sm font-bold text-blue-700">{order.parentOrderId.orderNumber}</p>
                </div>
                {(order.assignedVendorName || order.vendors?.[0]?.vendorName) && (
                  <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full border border-blue-200">
                    Vendor: {order.assignedVendorName || order.vendors?.[0]?.vendorName}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-blue-400" />
              </div>
            )}

            {/* Catalogue order items */}
            {!isAdhoc && (
              <div className="bg-white rounded-xl p-5">
                <h2 className="text-base font-bold text-slate-900 mb-4">Order Items</h2>
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex gap-4 pb-4 border-b last:border-b-0">
                      <img
                        src={item.productId?.images?.[0]?.url || 'https://via.placeholder.com/80'}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded-lg bg-slate-50"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">{item.name}</h3>
                        <p className="text-sm text-slate-600">SKU: {item.sku}</p>
                        <p className="text-sm text-slate-600">Quantity: {item.quantity}</p>
                      </div>
                      <div className="text-right">
                        {isBranchAdmin ? (
                          <p className="font-semibold text-slate-400">***</p>
                        ) : item.totalAmount != null ? (
                          <>
                            <p className="font-semibold text-slate-900">₹{item.totalAmount.toFixed(2)}</p>
                            <p className="text-sm text-slate-600">₹{item.unitPrice?.toFixed(2)} / unit</p>
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ad-Hoc Request Details */}
            {isAdhoc && ad && (
              <div className="bg-white rounded-lg border border-amber-200 p-6">
                <div className="flex items-center gap-2 mb-5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                    <ClipboardList className="w-4 h-4 text-amber-600" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">Ad-Hoc Request Details</h2>
                  {ad.urgency === 'urgent' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-600 border border-red-200 ml-auto">
                      <AlertCircle className="w-3 h-3" /> Urgent
                    </span>
                  )}
                </div>

                {/* Non-price fields — visible to all */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  {[
                    { label: 'Item Name', value: ad.itemName },
                    { label: 'Quantity',  value: `${ad.quantity} ${ad.unit}` },
                    { label: 'Urgency',   value: ad.urgency === 'urgent' ? '🔴 Urgent' : '🟢 Normal' },
                    { label: 'Requested By', value: order.placedBy ? `${order.placedBy.firstName} ${order.placedBy.lastName}` : '—' },
                  ].map(f => (
                    <div key={f.label} className="bg-slate-50 rounded-xl p-3.5">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">{f.label}</p>
                      <p className="text-sm font-semibold text-slate-900">{f.value}</p>
                    </div>
                  ))}
                </div>

                {/* Price section — central_admin and above only */}
                {canSeePrice && (
                  <div className="mb-4 space-y-3">
                    {/* Quoted price — shown prominently when set */}
                    {ad.quotedPrice ? (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                          <DollarSign className="w-5 h-5 text-emerald-600" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">Final Quoted Price (by TradeNXT ™)</p>
                          <p className="text-xl font-extrabold text-emerald-700">
                            ₹{ad.quotedPrice.toLocaleString('en-IN')} / {ad.unit}
                          </p>
                          <p className="text-sm text-emerald-600 mt-0.5">
                            Total: ₹{(ad.quotedPrice * ad.quantity).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
                        <Clock className="w-5 h-5 text-slate-400 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Final Price</p>
                          <p className="text-sm font-semibold text-slate-500">Pending — awaiting TradeNXT ™ quote</p>
                        </div>
                      </div>
                    )}

                    {/* Target price — only if central_admin set one */}
                    {ad.targetPrice && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5">
                        <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-1">Target Price (Budget Expectation)</p>
                        <p className="text-sm font-semibold text-blue-700">
                          ₹{ad.targetPrice.toLocaleString('en-IN')} / {ad.unit}
                          <span className="text-xs font-normal text-blue-500 ml-2">
                            (Total: ₹{(ad.targetPrice * ad.quantity).toLocaleString('en-IN')})
                          </span>
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="bg-slate-50 rounded-xl p-3.5 mb-3">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Description</p>
                  <p className="text-sm text-slate-700">{ad.itemDescription}</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
                  <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-1">Justification</p>
                  <p className="text-sm text-slate-700">{ad.justification}</p>
                </div>

                {/* Reference Image — visible to all roles */}
                {ad.referenceImageUrl ? (
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Reference Image</p>
                    <img
                      src={ad.referenceImageUrl}
                      alt="Reference"
                      className="w-full max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-50"
                    />
                  </div>
                ) : (isBranchAdmin || isCentralAdmin) && order.status === 'pending_approval' ? (
                  <div className="mt-4">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                      Reference Image <span className="text-slate-300 font-normal normal-case">(optional)</span>
                    </p>
                    <input
                      ref={refImageInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png"
                      onChange={handleRefImageUpload}
                      className="hidden"
                      id="ref-image-post"
                    />
                    <label
                      htmlFor="ref-image-post"
                      className={`flex items-center gap-3 px-4 py-3 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                        uploadingRefImage
                          ? 'border-slate-200 bg-slate-50 cursor-not-allowed'
                          : 'border-slate-200 hover:border-amber-400 hover:bg-amber-50/30'
                      }`}
                    >
                      {uploadingRefImage
                        ? <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                        : <ImagePlus className="w-5 h-5 text-slate-400 flex-shrink-0" />}
                      <div>
                        <p className="text-sm font-medium text-slate-600">
                          {uploadingRefImage ? 'Uploading…' : 'Add a reference photo'}
                        </p>
                        <p className="text-xs text-slate-400">JPG, PNG · max 5MB</p>
                      </div>
                    </label>
                    {refImageError && <p className="text-xs text-red-500 mt-1">{refImageError}</p>}
                  </div>
                ) : null}
              </div>
            )}

            {/* Delivery Proof */}
            {order.deliveryProof?.imageUrl ? (
              <div className="bg-white rounded-xl p-5">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Camera className="w-5 h-5" /> Delivery Proof
                  <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full ml-1 font-semibold">Uploaded</span>
                </h3>
                <img src={order.deliveryProof.imageUrl} alt="Delivery proof" className="w-full max-w-lg rounded-xl border border-slate-200 shadow-sm mb-3" />
                <p className="text-sm text-slate-500">
                  Uploaded on {new Date(order.deliveryProof.uploadedAt).toLocaleDateString('en-IN', {
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </p>
              </div>
            ) : order.status === 'shipped' && (
              <div className="bg-white rounded-xl p-5">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Camera className="w-5 h-5" /> Upload Delivery Proof
                </h3>
                <input
                  ref={deliveryProofInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!['image/jpeg', 'image/png'].includes(file.type)) { alert('Only JPG and PNG images are allowed'); return; }
                    if (file.size > 5 * 1024 * 1024) { alert('Image must be under 5MB'); return; }
                    setSelectedProofImage(file);
                    setProofImagePreview(URL.createObjectURL(file));
                  }}
                  className="hidden"
                  id="delivery-proof-input"
                />
                {!proofImagePreview ? (
                  <label htmlFor="delivery-proof-input" className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-10 cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition-all">
                    <div className="w-20 h-20 bg-slate-50 border border-slate-200 rounded-xl-xl flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-700">Click to upload delivery photo</p>
                    <p className="text-xs text-slate-400 mt-1">PNG, JPG up to 5MB</p>
                  </label>
                ) : (
                  <div>
                    <div className="relative inline-block mb-4">
                      <img src={proofImagePreview} alt="Preview" className="max-w-md w-full rounded-xl border border-slate-200 shadow-sm" />
                      <button
                        onClick={() => { setSelectedProofImage(null); setProofImagePreview(null); if (deliveryProofInputRef.current) deliveryProofInputRef.current.value = ''; }}
                        className="absolute top-2 right-2 w-7 h-7 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      onClick={async () => {
                        if (!selectedProofImage) return;
                        setUploadingProof(true);
                        try {
                          await orderService.uploadDeliveryProof(order._id, selectedProofImage);
                          setSelectedProofImage(null);
                          setProofImagePreview(null);
                          await fetchOrder();
                        } catch (err: any) {
                          alert(err.response?.data?.error || 'Failed to upload proof');
                        } finally {
                          setUploadingProof(false);
                        }
                      }}
                      disabled={uploadingProof}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-md hover:opacity-90 transition-all disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%),hsl(267,55%,22%))' }}
                    >
                      <Upload className="w-4 h-4" />
                      {uploadingProof ? 'Uploading…' : 'Upload Proof'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Delivery Challan card — shown when delivered */}
            {order.deliveryChallanNumber && order.status === 'delivered' && (
              <div className="bg-white rounded-lg border border-indigo-200 p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900">Delivery Challan</h3>
                    <p className="text-xs text-slate-500">Generated on {new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className="ml-auto text-sm font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full">
                    {order.deliveryChallanNumber}
                  </span>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => navigate(`/challans/${order.deliveryChallanId}`)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-all"
                    style={{ background: 'linear-gradient(135deg,hsl(220,45%,10%),hsl(267,55%,22%))' }}
                  >
                    <FileText className="w-4 h-4" /> View Challan
                  </button>
                  <button
                    onClick={() => { navigate(`/challans/${order.deliveryChallanId}`); setTimeout(() => window.print(), 800); }}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all"
                  >
                    🖨 Print Challan
                  </button>
                </div>
              </div>
            )}
          </div>

          {order.totals && !isBranchAdmin && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl p-5 sticky top-20">
                <h2 className="text-base font-bold text-slate-900 mb-4">Order Summary</h2>
                {isAdhoc && ad ? (
                  <div className="space-y-3">
                    {ad.quotedPrice ? (
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Quoted Price / Unit</span>
                          <span className="font-medium text-slate-900">₹{ad.quotedPrice.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-600">Quantity</span>
                          <span className="font-medium text-slate-900">{ad.quantity} {ad.unit}</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold border-t border-slate-200 pt-3">
                          <span>Total</span>
                          <span className="text-emerald-600">₹{(ad.quotedPrice * ad.quantity).toLocaleString('en-IN')}</span>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-4">
                        <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-slate-500">Price Pending</p>
                        <p className="text-xs text-slate-400 mt-1">Awaiting TradeNXT ™ quote</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="font-medium text-slate-900">₹{order.totals.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Tax (GST)</span>
                      <span className="font-medium text-slate-900">₹{order.totals.gstTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xl font-bold border-t border-slate-200 pt-3">
                      <span>Total</span>
                      <span>₹{order.totals.grandTotal.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {modal === 'approve' && order && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Approve Order</p>
                  <p className="text-xs text-slate-400">#{order.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5">
                <p className="text-xs text-emerald-600 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-emerald-700">{isBranchAdmin ? '***' : `₹${order.totals?.grandTotal?.toLocaleString()}`}</p>
              </div>
              <p className="text-sm text-slate-600">This will approve the order and move it forward for Main admin review.</p>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleApproveOrder} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                {processing ? 'Approving…' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {modal === 'reject' && order && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Reject Order</p>
                  <p className="text-xs text-slate-400">#{order.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-xs text-red-500 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-red-600">{isBranchAdmin ? '***' : `₹${order.totals?.grandTotal?.toLocaleString()}`}</p>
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
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-300 focus:border-red-400 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleRejectOrder} disabled={processing || !rejectionReason.trim()} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                {processing ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quote Price Modal (super_admin) */}
      {showQuoteModal && order && isAdhoc && ad && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Submit Price Quote</p>
                  <p className="text-xs text-slate-400">#{order.orderNumber}</p>
                </div>
              </div>
              <button onClick={() => setShowQuoteModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              {quoteError && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-600">{quoteError}</div>}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Quoted Price / Unit (₹) <span className="text-red-400">*</span></label>
                <input type="number" min="0.01" step="0.01" value={qPrice} onChange={e => { setQPrice(e.target.value); setQuoteError(''); }}
                  placeholder="0.00" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-200" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">HSN Code <span className="text-red-400">*</span></label>
                <div className="relative">
                  <input value={hsnInput} onChange={e => handleHsnSearch(e.target.value)}
                    placeholder="Type HSN code or item keyword…"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-200" />
                  {hsnLoading && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />}
                  {hsnResults.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                      {hsnResults.map((h: any) => (
                        <button key={h.hsnCode} onClick={() => { setHsnResolved(h); setHsnInput(h.hsnCode); setHsnResults([]); }}
                          className="w-full text-left px-4 py-2.5 hover:bg-emerald-50 text-sm border-b border-gray-50 last:border-0">
                          <span className="font-mono font-semibold">{h.hsnCode}</span> — {h.description} <span className="text-emerald-600">({h.gstRate}%)</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {hsnResolved && (
                  <div className="mt-2 bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm">
                    <p className="text-emerald-700 font-semibold">✅ HSN {hsnResolved.hsnCode} — {hsnResolved.description}</p>
                    <p className="text-emerald-600 text-xs">GST Rate: {hsnResolved.gstRate}%</p>
                  </div>
                )}
                {hsnInput.length >= 2 && !hsnResolved && !hsnLoading && hsnResults.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">❌ HSN code not recognized. Try searching by item name.</p>
                )}
              </div>
              <div className="text-xs text-slate-500">Quantity: {ad.quantity} {ad.unit}</div>
              {hsnResolved && qPrice && parseFloat(qPrice) > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-sm"><span className="text-slate-600">Subtotal ({ad.quantity} × ₹{parseFloat(qPrice).toLocaleString('en-IN')})</span><span className="font-semibold">₹{(parseFloat(qPrice) * ad.quantity).toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-slate-600">GST ({hsnResolved.gstRate}%)</span><span className="font-semibold">₹{(parseFloat(qPrice) * ad.quantity * hsnResolved.gstRate / 100).toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-base font-bold border-t border-emerald-200 pt-2"><span>Grand Total</span><span className="text-emerald-700">₹{(parseFloat(qPrice) * ad.quantity * (1 + hsnResolved.gstRate / 100)).toLocaleString('en-IN')}</span></div>
                </div>
              )}
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={() => setShowQuoteModal(false)} disabled={quoteSubmitting}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleSubmitQuote} disabled={quoteSubmitting || !hsnResolved}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                {quoteSubmitting ? 'Submitting…' : <><CheckCircle className="w-4 h-4" /> Submit Quote</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reorder items from this order ── */}
      {order.items && order.items.length > 0 && (
        <div className="mt-6 bg-white rounded-2xl border border-slate-100 shadow-md p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Reorder items from this order</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {order.items.map((item: any, i: number) => (
              <div key={i} onClick={() => navigate(`/product/${item.productId?._id || item.productId}`)} className="bg-slate-50 border border-slate-100 rounded-xl p-3 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                <div className="w-full h-24 rounded-lg bg-white border border-slate-100 flex items-center justify-center overflow-hidden mb-2">
                  {item.productId?.images?.[0]?.url
                    ? <img src={item.productId.images[0].url} alt={item.name} className="w-full h-full object-contain p-2" />
                    : <Package className="w-8 h-8 text-slate-300" />}
                </div>
                <p className="text-xs font-semibold text-slate-800 truncate">{item.name || item.productId?.name || 'Product'}</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{isBranchAdmin ? '***' : `\u20b9${(item.unitPrice || 0).toLocaleString('en-IN')}`}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── More Items to Explore ── */}
      {recommendedProducts.length > 0 && (
        <div className="mt-4 bg-white rounded-2xl border border-slate-100 shadow-md p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">More items to explore</h2>
            <button onClick={() => navigate('/products')} className="text-xs text-primary font-semibold hover:underline">See all →</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {recommendedProducts.map((p: any) => (
              <div key={p._id} onClick={() => navigate(`/product/${p._id}`)} className="bg-slate-50 border border-slate-100 rounded-xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group">
                <div className="w-full h-28 bg-white flex items-center justify-center overflow-hidden">
                  {p.images?.[0]?.url
                    ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform" />
                    : <Package className="w-8 h-8 text-slate-300" />}
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-semibold text-slate-800 truncate">{p.name}</p>
                  {p.brand && <p className="text-[10px] text-slate-400">{p.brand}</p>}
                  <p className="text-sm font-bold text-slate-900 mt-1">{isBranchAdmin ? '***' : `\u20b9${(p.customPrice || 0).toLocaleString('en-IN')}`}</p>
                  {p.inStock
                    ? <span className="text-[9px] font-bold text-emerald-600">In Stock</span>
                    : <span className="text-[9px] font-bold text-red-500">Out of Stock</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
