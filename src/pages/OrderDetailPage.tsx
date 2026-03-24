import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, Package, MapPin, Truck, ShoppingCart } from 'lucide-react';
import Header from '@/components/Header';
import StatusBadge from '@/components/ui/StatusBadge';
import DeliveryProofUpload from '@/components/DeliveryProofUpload';
import { orderService } from '../services/orderService';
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
  const { isBranchUser, user } = useAuthStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [markingDelivered, setMarkingDelivered] = useState(false);
  const [savedAddress, setSavedAddress] = useState<any>(null);

  const orderCreated = location.state?.orderCreated;

  const isCustomerAdmin = user?.role === 'customer_admin';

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

  const handleMarkAsDelivered = async () => {
    if (!order?.deliveryProof?.imageUrl) {
      alert('Please upload delivery proof before marking as delivered');
      return;
    }

    setMarkingDelivered(true);
    try {
      await orderService.updateOrderStatus(order._id, 'delivered', 'Order marked as delivered');
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update order status');
    } finally {
      setMarkingDelivered(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await orderService.updateOrderStatus(order!._id, newStatus, `Status changed to ${newStatus}`);
      await fetchOrder();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update order status');
    }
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
            <button
              onClick={() => handleStatusChange('processing')}
              className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200"
            >
              Mark Processing
            </button>
            <button
              onClick={() => handleStatusChange('shipped')}
              className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded text-sm hover:bg-indigo-200"
            >
              Mark Shipped
            </button>
          </div>

          {/* Approval Status */}
          {isBranchUser() && order.approvalStatus && order.approvalStatus !== 'not_required' && (
            <div className="mt-4 pt-4 border-t border-gray-200">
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

        <div className={`grid grid-cols-1 ${order.totals ? 'lg:grid-cols-3' : ''} gap-6`}>
          <div className={`${order.totals ? 'lg:col-span-2' : ''} space-y-6`}>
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
                      {item.totalAmount != null ? (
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

            {/* Delivery Proof Section - Always show for testing */}
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center gap-2">
                <Package className="w-5 h-5" />
                📸 Delivery Proof Upload (Testing)
              </h3>
              
              {!order.deliveryProof?.imageUrl ? (
                <div>
                  <p className="text-blue-800 mb-4 font-medium">⬇️ Upload proof of delivery below:</p>
                  <DeliveryProofUpload orderId={order._id} onSuccess={fetchOrder} />
                </div>
              ) : (
                <div>
                  <p className="text-green-700 font-medium mb-3">✅ Delivery proof uploaded successfully!</p>
                  <img
                    src={order.deliveryProof.imageUrl}
                    alt="Delivery proof"
                    className="w-full rounded-lg mb-3"
                  />
                  <p className="text-sm text-gray-600 mb-4">
                    Uploaded on {new Date(order.deliveryProof.uploadedAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  {order.status === 'shipped' && (
                    <button
                      onClick={handleMarkAsDelivered}
                      disabled={markingDelivered}
                      className="w-full bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {markingDelivered ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Updating...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          Mark as Delivered
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {order.totals && (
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
    </div>
  );
}
