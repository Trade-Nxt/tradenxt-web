import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { orderService } from '../services/orderService';
import { useAuthStore } from '@/stores/authStore';
import Header from '@/components/Header';
import { CheckCircle, XCircle, Clock, User } from 'lucide-react';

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
  items: OrderItem[];
  deliveryDetails: {
    address: {
      street: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
  totals: {
    subtotal: number;
    gstTotal: number;
    grandTotal: number;
  };
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isBranchUser } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const orderCreated = location.state?.orderCreated;

  useEffect(() => {
    if (id) {
      fetchOrder();
    }
  }, [id]);

  const fetchOrder = async () => {
    try {
      const response = await orderService.getOrderById(id!);
      setOrder(response.order);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch order details');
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

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading order details...</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-error-600 mb-4">{error || 'Order not found'}</div>
            <button
              onClick={() => navigate('/orders')}
              className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150 inline-flex items-center"
            >
              Back to Orders
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen py-8">
        <div className="max-w-6xl mx-auto px-6">
          {orderCreated && (
            <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-lg mb-6">
              <h2 className="text-lg font-semibold mb-1">Order Placed Successfully!</h2>
              <p className="text-sm">Your order has been received and is being processed.</p>
            </div>
          )}

          <div className="flex justify-between items-center mb-6">
            <button
              onClick={() => navigate('/orders')}
              className="text-blue-600 hover:underline"
            >
              ← Back to Orders
            </button>
          </div>

          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-2xl font-bold mb-2">Order #{order.orderNumber}</h1>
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
              <div className="flex flex-col items-end gap-2">
                <span className={`px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </span>
              </div>
            </div>

            {/* Approval Status Section */}
            {isBranchUser() && order.approvalStatus && order.approvalStatus !== 'not_required' && (
              <div className="mt-4 pt-4 border-t border-slate-200">
                {order.approvalStatus === 'pending' && (
                  <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 flex items-start gap-3">
                    <Clock className="w-5 h-5 text-warning-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-warning-700">Pending Approval</p>
                      <p className="text-sm text-warning-600 mt-1">Your order is awaiting approval from the main admin.</p>
                    </div>
                  </div>
                )}
                {order.approvalStatus === 'approved' && (
                  <div className="bg-success-50 border border-success-200 rounded-lg p-4 flex items-start gap-3">
                    <CheckCircle className="w-5 h-5 text-success-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-success-700">Order Approved</p>
                      <p className="text-sm text-success-600 mt-1">
                        Approved by {order.approvedBy?.firstName} {order.approvedBy?.lastName}
                        {order.approvedAt && ` on ${new Date(order.approvedAt).toLocaleDateString()}`}
                      </p>
                    </div>
                  </div>
                )}
                {order.approvalStatus === 'rejected' && (
                  <div className="bg-error-50 border border-error-200 rounded-lg p-4 flex items-start gap-3">
                    <XCircle className="w-5 h-5 text-error-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-error-700">Order Rejected</p>
                      {order.rejectionReason && (
                        <p className="text-sm text-error-600 mt-1">Reason: {order.rejectionReason}</p>
                      )}
                      {order.approvedBy && (
                        <p className="text-xs text-error-600 mt-1">
                          Rejected by {order.approvedBy.firstName} {order.approvedBy.lastName}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Order Items</h2>
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="flex gap-4 pb-4 border-b last:border-b-0">
                      <img
                        src={item.productId?.images?.[0] || 'https://via.placeholder.com/80'}
                        alt={item.name}
                        className="w-20 h-20 object-cover rounded"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold">{item.name}</h3>
                        <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                        <p className="text-sm text-gray-600">
                          Quantity: {item.quantity}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">₹{item.totalAmount.toFixed(2)}</p>
                        <p className="text-sm text-gray-600">₹{item.unitPrice.toFixed(2)} / unit</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {order.deliveryDetails?.address && (
                <div className="bg-white rounded-lg shadow p-6">
                  <h2 className="text-xl font-semibold mb-4">Delivery Address</h2>
                  <div className="text-gray-700">
                    <p>{order.deliveryDetails.address.street}</p>
                    <p>{order.deliveryDetails.address.city}, {order.deliveryDetails.address.state}</p>
                    <p>{order.deliveryDetails.address.pincode}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow p-6 sticky top-4">
                <h2 className="text-xl font-semibold mb-4">Order Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">₹{order.totals.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax (GST)</span>
                    <span className="font-medium">₹{order.totals.gstTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-3">
                    <span>Total</span>
                    <span>₹{order.totals.grandTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
