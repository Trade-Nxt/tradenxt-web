import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MapPin, Plus, Minus, Trash2 } from 'lucide-react';
import Header from '@/components/Header';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '../services/orderService';

interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart, removeItem, updateQuantity, getSubtotal, getTax, getGrandTotal } = useCartStore();
  const { isBranchUser } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isBranch = isBranchUser();
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddress>({
    street: '',
    city: '',
    state: '',
    pincode: ''
  });
  const orderInitiated = useRef(false);

  useEffect(() => {
    if (items.length === 0) {
      navigate('/home');
      return;
    }
  }, [items.length, navigate]);

  const handleAddressChange = (field: keyof DeliveryAddress, value: string) => {
    setDeliveryAddress(prev => ({ ...prev, [field]: value }));
  };

  const isAddressValid = () => {
    return deliveryAddress.street.trim() && 
           deliveryAddress.city.trim() && 
           deliveryAddress.state.trim() && 
           deliveryAddress.pincode.trim();
  };

  const placeOrder = async () => {
    console.log('=== PLACE ORDER DEBUG START ===');
    console.log('Address valid:', isAddressValid());
    console.log('Delivery address:', deliveryAddress);
    
    if (!isAddressValid()) {
      console.log('Address validation failed');
      setError('Please provide a complete delivery address');
      return;
    }

    if (orderInitiated.current) {
      console.log('Order already initiated, returning');
      return;
    }
    
    orderInitiated.current = true;
    setLoading(true);
    setError('');

    try {
      const orderItems = items.map(item => ({
        productId: item._id,
        quantity: item.quantity,
      }));

      console.log('Creating order with items:', orderItems);
      console.log('Creating order with address:', deliveryAddress);
      
      const response = await orderService.createOrder(orderItems, deliveryAddress);
      console.log('Order creation response:', response);
      
      // Store delivery address in localStorage as workaround
      const orderId = response.order?._id || response._id;
      localStorage.setItem(`deliveryAddress_${orderId}`, JSON.stringify(deliveryAddress));
      
      clearCart();
      navigate(`/orders/${orderId}`, { state: { orderCreated: true } });
    } catch (err: any) {
      console.error('Order creation error:', err);
      console.error('Error response:', err.response?.data);
      setError(err.response?.data?.message || 'Failed to place order');
      setLoading(false);
      orderInitiated.current = false;
    }
    console.log('=== PLACE ORDER DEBUG END ===');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center max-w-md">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <div className="text-lg font-semibold text-gray-900 mb-2">Sending your PO...</div>
            {isBranchUser() ? (
              <div className="mt-4">
                <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg flex items-start gap-3 text-left">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm">Approval Required</p>
                    <p className="text-xs mt-1">Your PO will be sent to the main admin for approval. You will be notified once it's reviewed.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-gray-500">Please wait</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="mb-6">
          <button
            onClick={() => navigate('/cart')}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Cart
          </button>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Items & Delivery Address */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Items ({items.length})</h2>
              <div className="space-y-4">
                {items.map(item => (
                  <div key={item._id} className="flex gap-4 pb-4 border-b last:border-b-0">
                    <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                      ) : (
                        <span className="text-2xl">📦</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                      <p className="text-sm font-medium text-gray-900">{isBranch ? '***' : `₹${(item.customPrice || 0).toLocaleString()}`} × {item.quantity}</p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <button onClick={() => removeItem(item._id)} className="text-gray-400 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => updateQuantity(item._id, Math.max(item.minOrderQty, item.quantity - 1))}
                          className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-50"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-50"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="font-bold text-gray-900">{isBranch ? '***' : `₹${((item.customPrice || 0) * item.quantity).toLocaleString()}`}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Delivery Address
                </h2>
                {!showAddressForm && isAddressValid() && (
                  <button
                    onClick={() => setShowAddressForm(true)}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    Edit
                  </button>
                )}
              </div>

              {!showAddressForm && isAddressValid() ? (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-900">{deliveryAddress.street}</p>
                  <p className="text-gray-900">{deliveryAddress.city}, {deliveryAddress.state}</p>
                  <p className="text-gray-900">{deliveryAddress.pincode}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
                    <input
                      type="text"
                      value={deliveryAddress.street}
                      onChange={(e) => handleAddressChange('street', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter street address"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                      <input
                        type="text"
                        value={deliveryAddress.city}
                        onChange={(e) => handleAddressChange('city', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter city"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
                      <input
                        type="text"
                        value={deliveryAddress.state}
                        onChange={(e) => handleAddressChange('state', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter state"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
                    <input
                      type="text"
                      value={deliveryAddress.pincode}
                      onChange={(e) => handleAddressChange('pincode', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter pincode"
                      maxLength={6}
                    />
                  </div>
                  {showAddressForm && isAddressValid() && (
                    <button
                      onClick={() => setShowAddressForm(false)}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Save Address
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-20">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-700">
                  <span>Subtotal</span>
                  <span className="font-semibold">{isBranch ? '***' : `₹${getSubtotal().toLocaleString()}`}</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>Tax (GST)</span>
                  <span className="font-semibold">{isBranch ? '***' : `₹${getTax().toLocaleString()}`}</span>
                </div>
                <div className="border-t border-gray-200 pt-3 flex justify-between font-bold text-xl text-gray-900">
                  <span>Total</span>
                  <span>{isBranch ? '***' : `₹${getGrandTotal().toLocaleString()}`}</span>
                </div>
              </div>

              {isBranchUser() && (
                <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg mb-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-xs">Approval Required</p>
                      <p className="text-xs mt-1">Your PO will need admin approval before processing.</p>
                    </div>
                  </div>
                </div>
              )}
              
              <button 
                onClick={placeOrder}
                disabled={!isAddressValid() || loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
              >
                {loading ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
