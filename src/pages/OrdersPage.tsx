import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { useAuthStore } from '@/stores/authStore';
import Header from '@/components/Header';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

interface Order {
  _id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  approvalStatus?: string;
  rejectionReason?: string;
  totals: {
    grandTotal: number;
  };
  items: any[];
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const { isBranchUser } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderService.getOrders();
      setOrders(response.orders || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch orders');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-warning-50 text-warning-700',
      confirmed: 'bg-info-50 text-info-700',
      shipped: 'bg-info-50 text-info-700',
      delivered: 'bg-success-50 text-success-700',
      cancelled: 'bg-error-50 text-error-700',
      draft: 'bg-slate-100 text-slate-700',
      approved: 'bg-success-50 text-success-700',
      pending_approval: 'bg-warning-50 text-warning-700',
    };
    return colors[status.toLowerCase()] || 'bg-slate-100 text-slate-700';
  };

  const getApprovalStatusBadge = (approvalStatus?: string) => {
    if (!approvalStatus || approvalStatus === 'not_required') return null;
    
    const badges: Record<string, { icon: any; color: string; text: string }> = {
      pending: { icon: Clock, color: 'bg-warning-50 text-warning-700 border-warning-200', text: 'Pending Approval' },
      approved: { icon: CheckCircle, color: 'bg-success-50 text-success-700 border-success-200', text: 'Approved' },
      rejected: { icon: XCircle, color: 'bg-error-50 text-error-700 border-error-200', text: 'Rejected' },
    };
    
    const badge = badges[approvalStatus];
    if (!badge) return null;
    
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border ${badge.color}`}>
        <Icon className="w-3 h-3" />
        {badge.text}
      </span>
    );
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-lg text-slate-500">Loading orders...</div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-error-600">{error}</div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen py-8">
        <div className="max-w-6xl mx-auto px-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">My Orders</h1>
          <button
            onClick={() => navigate('/home')}
            className="text-brand-blue hover:text-blue-700 font-medium text-sm transition-colors duration-150"
          >
            Continue Procuring
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
            <h2 className="text-xl font-semibold text-brand-navy mb-2">No orders yet</h2>
            <p className="text-slate-500 mb-6">Start shopping to place your first order</p>
            <button
              onClick={() => navigate('/home')}
              className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150 inline-flex items-center"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order._id}
                className="bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                onClick={() => navigate(`/orders/${order._id}`)}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-base font-semibold text-brand-navy">Order #{order.orderNumber}</h3>
                    <p className="text-sm text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                    {order.rejectionReason && (
                      <p className="text-xs text-error-600 mt-1">
                        Rejection: {order.rejectionReason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded text-xs font-medium ${getStatusColor(order.status)}`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                    {isBranchUser() && getApprovalStatusBadge(order.approvalStatus)}
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <div className="text-sm text-slate-500">
                    {order.items.length} item{order.items.length > 1 ? 's' : ''}
                  </div>
                  <div className="text-lg font-bold text-brand-navy">
                    ₹{order.totals.grandTotal.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </>
  );
}
