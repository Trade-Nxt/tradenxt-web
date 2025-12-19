import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '../services/orderService';
import Header from '@/components/Header';
import { AlertCircle } from 'lucide-react';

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
    <>
      <Header />
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          {loading && (
            <>
              <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <div className="text-lg font-semibold text-brand-navy mb-2">Placing your order...</div>
              {isBranchUser() ? (
                <div className="max-w-md mx-auto mt-4">
                  <div className="bg-warning-50 border border-warning-200 text-warning-700 px-4 py-3 rounded-lg flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div className="text-left">
                      <p className="font-semibold text-sm">Approval Required</p>
                      <p className="text-xs mt-1">Your order will be sent to the main admin for approval. You will be notified once it's reviewed.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">Please wait</div>
              )}
            </>
          )}
          {error && (
            <>
              <div className="text-error-600 text-lg mb-4">{error}</div>
              <button
                onClick={() => navigate('/cart')}
                className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150 inline-flex items-center"
              >
                Back to Cart
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
