import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Header from '@/components/Header';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '../services/orderService';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart } = useCartStore();
  const { isBranchUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const orderInitiated = useRef(false);

  useEffect(() => {
    if (items.length === 0) {
      navigate('/home');
      return;
    }
    if (!orderInitiated.current) {
      orderInitiated.current = true;
      placeOrder();
    }
  }, []);

  const placeOrder = async () => {
    try {
      const orderItems = items.map(item => ({
        productId: item._id,
        quantity: item.quantity,
      }));

      const response = await orderService.createOrder(orderItems);
      clearCart();
      navigate(`/orders/${response.order?._id || response._id}`, { state: { orderCreated: true } });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to place order');
      setLoading(false);
      orderInitiated.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="flex items-center justify-center py-20">
        <div className="text-center max-w-md">
          {loading && (
            <>
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <div className="text-lg font-semibold text-gray-900 mb-2">Submitting your requisition...</div>
              {isBranchUser() ? (
                <div className="mt-4">
                  <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg flex items-start gap-3 text-left">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-sm">Approval Required</p>
                      <p className="text-xs mt-1">Your requisition will be sent to the main admin for approval. You will be notified once it's reviewed.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-gray-500">Please wait</div>
              )}
            </>
          )}
          {error && (
            <>
              <div className="text-red-600 text-lg mb-4">{error}</div>
              <button
                onClick={() => navigate('/cart')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
              >
                Back to Cart
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
