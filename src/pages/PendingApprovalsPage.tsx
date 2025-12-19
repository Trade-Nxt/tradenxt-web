import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { orderApprovalService } from '@/services/orderApprovalService';
import Header from '@/components/Header';
import { CheckCircle, XCircle, Building2, Package } from 'lucide-react';

interface Order {
  _id: string;
  orderNumber: string;
  branchId: {
    branchName: string;
    branchCode: string;
  };
  placedBy: {
    firstName: string;
    lastName: string;
  };
  totals: {
    grandTotal: number;
  };
  items: any[];
  createdAt: string;
}

export default function PendingApprovalsPage() {
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!isMainAdmin()) {
      navigate('/home');
      return;
    }
    fetchPendingOrders();
  }, []);

  const fetchPendingOrders = async () => {
    try {
      const data = await orderApprovalService.getPendingApprovals();
      setOrders(data.orders || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load pending orders');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedOrder) return;
    setProcessing(true);
    try {
      await orderApprovalService.approveOrder(selectedOrder._id);
      alert('Order approved successfully!');
      setShowApproveModal(false);
      setSelectedOrder(null);
      fetchPendingOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to approve order');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedOrder || !rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }
    setProcessing(true);
    try {
      await orderApprovalService.rejectOrder(selectedOrder._id, rejectionReason);
      alert('Order rejected successfully!');
      setShowRejectModal(false);
      setSelectedOrder(null);
      setRejectionReason('');
      fetchPendingOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to reject order');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading pending approvals...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-6">
          <h1 className="text-3xl font-bold text-brand-navy mb-6">Pending Approvals</h1>

          {error && (
            <div className="bg-error-50 border border-error-200 text-error-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {orders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
              <CheckCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-brand-navy mb-2">No Pending Approvals</h3>
              <p className="text-slate-600">All orders have been processed</p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div key={order._id} className="bg-white border border-slate-200 rounded-lg p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-brand-navy">Order #{order.orderNumber}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                        <div className="flex items-center gap-1">
                          <Building2 className="w-4 h-4" />
                          <span>{order.branchId.branchName}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Package className="w-4 h-4" />
                          <span>{order.items.length} items</span>
                        </div>
                        <span>Placed by: {order.placedBy.firstName} {order.placedBy.lastName}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-brand-navy">₹{order.totals.grandTotal.toLocaleString()}</p>
                      <p className="text-sm text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => navigate(`/orders/${order._id}`)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-brand-navy font-semibold h-10 rounded-lg transition-colors duration-150"
                    >
                      View Details
                    </button>
                    <button
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowApproveModal(true);
                      }}
                      className="flex-1 bg-success-600 hover:bg-success-700 text-white font-semibold h-10 rounded-lg flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <CheckCircle className="w-5 h-5" />
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        setSelectedOrder(order);
                        setShowRejectModal(true);
                      }}
                      className="flex-1 bg-error-600 hover:bg-error-700 text-white font-semibold h-10 rounded-lg flex items-center justify-center gap-2 transition-colors duration-150"
                    >
                      <XCircle className="w-5 h-5" />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {showApproveModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-brand-navy mb-4">Approve Order</h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to approve order #{selectedOrder.orderNumber} for ₹{selectedOrder.totals.grandTotal.toLocaleString()}?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setSelectedOrder(null);
                }}
                disabled={processing}
                className="flex-1 bg-slate-200 hover:bg-slate-300 text-brand-navy font-semibold h-10 rounded-lg transition-colors duration-150 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={processing}
                className="flex-1 bg-success-600 hover:bg-success-700 text-white font-semibold h-10 rounded-lg transition-colors duration-150 disabled:opacity-50"
              >
                {processing ? 'Approving...' : 'Confirm Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-brand-navy mb-4">Reject Order</h3>
            <p className="text-slate-600 mb-4">
              Order #{selectedOrder.orderNumber}
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Enter rejection reason (required)"
              className="w-full border border-slate-300 rounded-lg p-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-brand-blue"
              rows={4}
            />
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedOrder(null);
                  setRejectionReason('');
                }}
                disabled={processing}
                className="flex-1 bg-slate-200 hover:bg-slate-300 text-brand-navy font-semibold h-10 rounded-lg transition-colors duration-150 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={processing}
                className="flex-1 bg-error-600 hover:bg-error-700 text-white font-semibold h-10 rounded-lg transition-colors duration-150 disabled:opacity-50"
              >
                {processing ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
