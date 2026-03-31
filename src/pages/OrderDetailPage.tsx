import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Package, MapPin, Truck, ShoppingCart, MessageSquare, X } from 'lucide-react';
import Header from '@/components/Header';
import StatusBadge from '@/components/ui/StatusBadge';

import { orderService } from '../services/orderService';
import { orderApprovalService } from '@/services/orderApprovalService';
import { useAuthStore } from '@/stores/authStore';

interface OrderItem {
  productId: {
    _id: string;
    name: string;
    sku: string;
    images: string[];
  };
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  gstAmount: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  approvalStatus?: string;
  approvedBy?: {
    firstName: string;
    lastName: string;
  };
  approvedAt?: string;
  rejectionReason?: string;
  approvals?: {
    approverRole: string;
    status: string;
  }[];
  items: OrderItem[];
  deliveryDetails?: {
    address?: {
      street: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  deliveryAddress?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  totals: {
    subtotal: number;
    gstTotal: number;
    grandTotal: number;
  };
  deliveryProof?: {
    imageUrl: string;
    uploadedBy: string;
    uploadedAt: string;
  };
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isBranchUser, isMainAdmin, user } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  const [savedAddress, setSavedAddress] = useState<any>(null);
  const [modal, setModal] = useState<'approve' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const orderCreated = location.state?.orderCreated;

  const isCustomerAdmin = user?.role === 'customer_admin';
  const isBranch = isBranchUser();

  useEffect(() => {
    if (id) {
      fetchOrder();
      // Load saved address from localStorage
      const savedAddr = localStorage.getItem(`deliveryAddress_${id}`);
      if (savedAddr) {
        setSavedAddress(JSON.parse(savedAddr));
      }
    }
  }, [id]);

  const fetchOrder = async () => {
    try {
      console.log('=== FETCH ORDER DEBUG START ===');
      console.log('Fetching order with ID:', id);
      const response = await orderService.getOrderById(id!);
      console.log('Order fetch response:', response);
      console.log('Order object:', response.order);
      setOrder(response.order);
    } catch (err) {
      console.error('Failed to fetch order:', err);
    } finally {
      setLoading(false);
    }
    console.log('=== FETCH ORDER DEBUG END ===');
  };

  const getOrderStatusSteps = () => {
    const steps = [
      { key: 'pending_approval', label: 'Pending', icon: ShoppingCart },
      { key: 'approved', label: 'Approved', icon: CheckCircle },
      { key: 'processing', label: 'Processing', icon: Clock },
      { key: 'shipped', label: 'Shipped', icon: Truck },
      { key: 'delivered', label: 'Delivered', icon: Package }
    ];

    const statusOrder = ['pending_approval', 'approved', 'processing', 'shipped', 'delivered'];
    const currentStatus = order?.status || 'pending_approval';
    const currentIndex = statusOrder.indexOf(currentStatus === 'draft' ? 'pending_approval' : currentStatus);

    return steps.map((step, index) => ({
      ...step,
      completed: index <= currentIndex,
      current: index === currentIndex
    }));
  };



  const canApproveOrder = () =>
    isMainAdmin() && order?.approvalStatus === 'pending' &&
    order?.approvals?.some(a => a.approverRole === 'central_admin' && a.status === 'pending');

  const closeModal = () => { setModal(null); setRejectionReason(''); };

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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading order details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-red-600 mb-4">Order not found</div>
            <button
              onClick={() => navigate('/orders')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Back to Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-6">
        {orderCreated && (
          <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-6">
            <h2 className="text-lg font-semibold mb-1">Order Placed Successfully!</h2>
            <p className="text-sm">Your order has been received and is being processed.</p>
          </div>
        )}

        <button
          onClick={() => navigate('/orders')}
          className="text-blue-600 hover:text-blue-700 mb-6 font-medium"
        >
          ← Back to Orders
        </button>

        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Order #{order.orderNumber}</h1>
              <p className="text-gray-600">
                Placed on {new Date(order.createdAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <StatusBadge status={order.status as any} size="md" />
          </div>
          
          {/* Status Change Buttons for Testing */}
          <div className="mt-4 flex gap-2 flex-wrap">
            {canApproveOrder() && (
              <>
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
              </>
            )}

          </div>

          {/* Approval Status */}
          {isBranchUser() && order.approvalStatus && order.approvalStatus !== 'not_required' && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              {order.approvalStatus === 'pending' && (() => {
                const centralPending = order.approvals?.some(a => a.approverRole === 'central_admin' && a.status === 'pending');
                return (
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start gap-3">
                    <Clock className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-orange-700">Pending Approval</p>
                      <p className="text-sm text-orange-600 mt-1">
                        {centralPending
                          ? 'Your order is awaiting approval of Central admin.'
                          : 'Your order is approved by Central admin but awaiting approval of Main admin.'}
                      </p>
                    </div>
                  </div>
                );
              })()}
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
                    {order.rejectionReason && (
                      <p className="text-sm text-red-600 mt-1">Reason: {order.rejectionReason}</p>
                    )}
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
        </div>

        <div className={`grid grid-cols-1 ${order.totals && !isBranch ? 'lg:grid-cols-3' : ''} gap-6`}>
          <div className={`${order.totals && !isBranch ? 'lg:col-span-2' : ''} space-y-6`}>
            {/* Order Tracking */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Order Tracking</h2>
              <div className="relative">
                <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-gray-200"></div>
                <div className="space-y-6">
                  {getOrderStatusSteps().map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <div key={step.key} className="relative flex items-center">
                        <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center ${
                          step.completed 
                            ? 'bg-green-500 text-white' 
                            : step.current 
                            ? 'bg-blue-500 text-white' 
                            : 'bg-gray-200 text-gray-400'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="ml-4">
                          <p className={`font-medium ${
                            step.completed || step.current ? 'text-gray-900' : 'text-gray-400'
                          }`}>
                            {step.label}
                          </p>
                          {step.current && (
                            <p className="text-sm text-blue-600">Current Status</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Items</h2>
              <div className="space-y-4">
                {order.items.map((item, index) => (
                  <div key={index} className="flex gap-4 pb-4 border-b last:border-b-0">
                    <img
                      src={item.productId?.images?.[0]?.url || 'https://via.placeholder.com/80'}
                      alt={item.productId?.images?.[0]?.alt || item.name}
                      className="w-20 h-20 object-cover rounded-lg bg-gray-50"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                      <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      {isBranch ? (
                        <p className="font-semibold text-gray-400">***</p>
                      ) : item.totalAmount != null ? (
                        <>
                          <p className="font-semibold text-gray-900">₹{item.totalAmount.toFixed(2)}</p>
                          <p className="text-sm text-gray-600">₹{item.unitPrice?.toFixed(2)} / unit</p>
                        </>
                      ) : (
                        <p className="font-semibold text-gray-400">₹ ***</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address - Always show */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Delivery Address
              </h2>
              
              {(order.deliveryDetails?.address || order.deliveryAddress || savedAddress) ? (
                <div className="text-gray-700">
                  <p>{order.deliveryDetails?.address?.street || order.deliveryAddress?.street || savedAddress?.street}</p>
                  <p>{order.deliveryDetails?.address?.city || order.deliveryAddress?.city || savedAddress?.city}, {order.deliveryDetails?.address?.state || order.deliveryAddress?.state || savedAddress?.state}</p>
                  <p>{order.deliveryDetails?.address?.pincode || order.deliveryAddress?.pincode || savedAddress?.pincode}</p>
                </div>
              ) : (
                <div className="text-gray-500 italic">
                  <p>No delivery address provided</p>
                </div>
              )}
            </div>

            {/* Delivery Proof - View only (no upload/mark actions for web users) */}
            {order.deliveryProof?.imageUrl && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Delivery Proof
                </h3>
                <p className="text-green-700 font-medium mb-3">✅ Delivery proof uploaded</p>
                <img
                  src={order.deliveryProof.imageUrl}
                  alt="Delivery proof"
                  className="w-full rounded-lg mb-3"
                />
                <p className="text-sm text-gray-600">
                  Uploaded on {new Date(order.deliveryProof.uploadedAt).toLocaleDateString('en-IN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            )}
          </div>

          {order.totals && !isBranch && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-20">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium text-gray-900">₹{order.totals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax (GST)</span>
                    <span className="font-medium text-gray-900">₹{order.totals.gstTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold border-t border-gray-200 pt-3">
                    <span>Total</span>
                    <span>₹{order.totals.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {modal === 'approve' && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Approve Order</p>
                  <p className="text-xs text-gray-400">#{order.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-5">
                <p className="text-xs text-emerald-600 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-emerald-700">{isBranch ? '***' : `₹${order.totals?.grandTotal?.toLocaleString()}`}</p>
              </div>
              <p className="text-sm text-gray-600">This will approve the order and move it forward for Main admin review.</p>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleApproveOrder} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#10b981,#059669)' }}>
                {processing ? 'Approving…' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {modal === 'reject' && order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(15,23,42,0.55)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">Reject Order</p>
                  <p className="text-xs text-gray-400">#{order.orderNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-xs text-red-500 font-medium">Order Amount</p>
                <p className="text-2xl font-extrabold text-red-600">{isBranch ? '***' : `₹${order.totals?.grandTotal?.toLocaleString()}`}</p>
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                  <MessageSquare className="w-3.5 h-3.5" /> Rejection Reason <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  placeholder="Explain why this order is being rejected…"
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700 placeholder-gray-400 outline-none focus:ring-2 focus:ring-red-300 focus:border-red-400 resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 px-6 pb-6">
              <button onClick={closeModal} disabled={processing} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 disabled:opacity-50">Cancel</button>
              <button onClick={handleRejectOrder} disabled={processing || !rejectionReason.trim()} className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 shadow-sm" style={{ background: 'linear-gradient(135deg,#ef4444,#dc2626)' }}>
                {processing ? 'Rejecting…' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
