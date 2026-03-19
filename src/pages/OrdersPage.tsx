import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import Header from '@/components/Header';
import OrderCard from '@/components/ui/OrderCard';
import StatusBadge from '@/components/ui/StatusBadge';
import { orderService } from '../services/orderService';
import { useAuthStore } from '@/stores/authStore';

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
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await orderService.getOrders();
      setOrders(response.orders || []);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true;
    if (filter === 'pending') {
      return order.status.toLowerCase() === 'pending' || order.status.toLowerCase() === 'pending_approval';
    }
    return order.status.toLowerCase() === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading orders...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">My Requisitions</h1>
          <button
            onClick={() => navigate('/products')}
            className="text-blue-600 hover:text-blue-700 font-medium text-sm"
          >
            Continue Browsing
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {['all', 'pending', 'approved', 'rejected', 'processing', 'shipped', 'delivered', 'cancelled'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No requisitions found</h2>
            <p className="text-gray-500 mb-6">Start browsing to create your first requisition</p>
            <button
              onClick={() => navigate('/products')}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <div key={order._id}>
                <OrderCard
                  orderNumber={order.orderNumber}
                  itemsDescription={`${order.items.length} item${order.items.length > 1 ? 's' : ''}`}
                  amount={order.totals?.grandTotal}
                  hideAmount={!order.totals}
                  status={order.status as any}
                  date={new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                  onClick={() => navigate(`/orders/${order._id}`)}
                />
                {isBranchUser() && order.approvalStatus && order.approvalStatus !== 'not_required' && (
                  <div className="ml-4 mt-2">
                    <StatusBadge status={order.approvalStatus as any} size="sm" />
                    {order.rejectionReason && (
                      <p className="text-xs text-red-600 mt-1">Reason: {order.rejectionReason}</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
