import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MapPin, Plus, Minus, Trash2, CheckCircle2, ChevronDown, ChevronUp, Building2 } from 'lucide-react';
import Header from '@/components/Header';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderService, ShippingAddressOverride } from '../services/orderService';
import { branchService } from '../services/branchService';
import { savedAddressService, SavedAddress } from '../services/savedAddressService';

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

interface NewAddressForm {
  label: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

const emptyForm = (): NewAddressForm => ({
  label: '', addressLine1: '', addressLine2: '',
  city: '', state: '', pincode: '', country: 'India'
});

type Selection = 'default' | string | 'new'; // 'default' | savedAddress._id | 'new'

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart, removeItem, updateQuantity, getSubtotal, getTax, getGrandTotal } = useCartStore();
  const { isBranchUser, user } = useAuthStore();
  const isBranch = isBranchUser();

  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState('');
  const [addrLoading, setAddrLoading]   = useState(true);

  // Branch default ship-to address
  const [branchShipTo, setBranchShipTo] = useState<any>(null);
  // Saved addresses for this branch
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);

  // Which option is selected
  const [selection, setSelection]       = useState<Selection>('default');
  // New address form state
  const [newForm, setNewForm]           = useState<NewAddressForm>(emptyForm());
  const [newFormErrors, setNewFormErrors] = useState<Partial<NewAddressForm>>({});
  const [showNewForm, setShowNewForm]   = useState(false);

  const orderInitiated = useRef(false);

  const branchId  = (user?.branchId as any)?._id || user?.branchId || '';
  const customerId = (user?.customerId as any)?._id || user?.customerId || '';
  // central_admin has no branchId — use customerId as the scope key for saved addresses
  const scopeId    = branchId || customerId;

  useEffect(() => {
    if (items.length === 0) { navigate('/home'); return; }
    if (!scopeId) { setAddrLoading(false); return; }

    const addrEndpoint = branchId
      ? savedAddressService.getSavedAddresses(branchId)
      : savedAddressService.getSavedAddresses(customerId, true); // true = use /customers/ route

    Promise.all([
      branchId ? branchService.getBranchById(branchId) : Promise.resolve(null),
      addrEndpoint
    ]).then(([branchRes, saved]) => {
      const branch = branchRes ? (branchRes.branch || branchRes) : null;
      const shipTo = branch?.shipToAddress || null;
      setBranchShipTo(shipTo);
      setSavedAddresses(saved);

      if (!shipTo?.addressLine1) {
        if (saved.length > 0) {
          setSelection(saved[0]._id);
        } else {
          setSelection('new');
          setShowNewForm(true);
        }
      }
    }).catch(err => {
      console.error('Failed to load address data:', err);
    }).finally(() => setAddrLoading(false));
  }, [scopeId, items.length]);

  // Derive the shippingAddressOverride to send
  const getShippingOverride = (): ShippingAddressOverride | undefined => {
    if (selection === 'default') return undefined;
    if (selection === 'new') {
      return {
        addressLine1: newForm.addressLine1,
        addressLine2: newForm.addressLine2 || undefined,
        city:         newForm.city,
        state:        newForm.state,
        pincode:      newForm.pincode,
        country:      newForm.country,
        label:        newForm.label || undefined,
      };
    }
    // saved address selected
    const saved = savedAddresses.find(a => a._id === selection);
    if (!saved) return undefined;
    return {
      addressLine1: saved.addressLine1,
      addressLine2: saved.addressLine2 || undefined,
      city:         saved.city,
      state:        saved.state,
      pincode:      saved.pincode,
      country:      saved.country,
      label:        saved.label,
    };
  };

  const validateNewForm = (): boolean => {
    const e: Partial<NewAddressForm> = {};
    if (!newForm.addressLine1.trim()) e.addressLine1 = 'Required';
    if (!newForm.city.trim())         e.city         = 'Required';
    if (!newForm.state.trim())        e.state        = 'Required';
    if (!PINCODE_REGEX.test(newForm.pincode)) e.pincode = 'Invalid 6-digit pincode';
    setNewFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const isReadyToOrder = (): boolean => {
    if (selection === 'default') return !!branchShipTo?.addressLine1;
    if (selection === 'new') return (
      !!newForm.addressLine1.trim() &&
      !!newForm.city.trim() &&
      !!newForm.state.trim() &&
      PINCODE_REGEX.test(newForm.pincode)
    );
    return !!savedAddresses.find(a => a._id === selection);
  };

  const placeOrder = async () => {
    if (selection === 'new' && !validateNewForm()) return;
    if (orderInitiated.current) return;
    orderInitiated.current = true;
    setLoading(true);
    setError('');

    try {
      const orderItems = items.map(item => ({ productId: item._id, quantity: item.quantity }));
      const override   = getShippingOverride();
      const response   = await orderService.createOrder(orderItems, undefined, override);
      const orderId    = response.order?._id || response._id;
      clearCart();
      navigate(`/orders/${orderId}`, { state: { orderCreated: true } });
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to place order');
      setLoading(false);
      orderInitiated.current = false;
    }
  };

  const inputCls = (err?: string) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
      err ? 'border-red-400 bg-red-50 focus:ring-red-200' : 'border-slate-300 focus:ring-primary/30 focus:border-primary'
    }`;

  const cardCls = (active: boolean) =>
    `relative rounded-xl border-2 p-3 cursor-pointer transition-all duration-150 ${
      active
        ? 'border-primary bg-primary-50/40 shadow-sm'
        : 'border-slate-200 bg-white hover:border-slate-300'
    }`;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center max-w-md">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <div className="text-lg font-semibold text-gray-900 mb-2">Sending your PO...</div>
            {isBranchUser() && (
              <div className="mt-4 bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg flex items-start gap-3 text-left">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Approval Required</p>
                  <p className="text-xs mt-1">Your PO will be sent to the admin for approval.</p>
                </div>
              </div>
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
        <button onClick={() => navigate('/cart')} className="text-primary hover:text-primary-700 font-medium mb-6 block">
          ← Back to Cart
        </button>

        <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">

            {/* Order Items */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Order Items ({items.length})</h2>
              <div className="space-y-4">
                {items.map(item => (
                  <div key={item._id} className="flex gap-4 pb-4 border-b last:border-b-0">
                    <div className="w-16 h-16 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      {item.image
                        ? <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                        : <span className="text-2xl">📦</span>}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {isBranch ? '***' : `₹${(item.customPrice || 0).toLocaleString()}`} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <button onClick={() => removeItem(item._id)} className="text-gray-400 hover:text-red-600">
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQuantity(item._id, Math.max(item.minOrderQty || 1, item.quantity - 1))}
                          className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-50">
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item._id, item.quantity + 1)}
                          className="w-6 h-6 border border-gray-300 rounded flex items-center justify-center hover:bg-gray-50">
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <p className="font-bold text-gray-900">
                        {isBranch ? '***' : `₹${((item.customPrice || 0) * item.quantity).toLocaleString()}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Address */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Delivery Address
              </h2>

              {addrLoading ? (
                <div className="space-y-3">
                  {[1, 2].map(i => (
                    <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">

                  {/* Branch Default — only shown when shipToAddress exists on branch */}
                  {branchShipTo?.addressLine1 ? (
                    <div className={cardCls(selection === 'default')}
                      onClick={() => { setSelection('default'); setShowNewForm(false); }}>
                      <div className="flex items-start gap-3">
                        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 ${
                          selection === 'default' ? 'border-primary bg-primary' : 'border-slate-300'
                        }`}>
                          {selection === 'default' && <div className="w-2 h-2 bg-white rounded-full m-auto mt-0.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            <span className="text-xs font-semibold text-slate-800">Branch Default</span>
                            <span className="text-[10px] font-bold bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">Default</span>
                          </div>
                          <p className="text-xs text-slate-500">{branchShipTo.addressLine1}</p>
                          {branchShipTo.addressLine2 && <p className="text-xs text-slate-500">{branchShipTo.addressLine2}</p>}
                          <p className="text-xs text-slate-500">
                            {branchShipTo.city}, {branchShipTo.state} — {branchShipTo.pincode}
                          </p>
                        </div>
                        {selection === 'default' && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                      <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-700">
                        No default ship-to address is set for this branch. Please select a saved address or enter a new one below.
                      </p>
                    </div>
                  )}

                  {/* Saved Addresses */}
                  {savedAddresses.map(addr => (
                    <div key={addr._id} className={cardCls(selection === addr._id)}
                      onClick={() => { setSelection(addr._id); setShowNewForm(false); }}>
                      <div className="flex items-start gap-3">
                        <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 ${
                          selection === addr._id ? 'border-primary bg-primary' : 'border-slate-300'
                        }`}>
                          {selection === addr._id && <div className="w-2 h-2 bg-white rounded-full m-auto mt-0.5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-800 mb-0.5">{addr.label || `${addr.city} Address`}</p>
                          <p className="text-xs text-slate-500">{addr.addressLine1}</p>
                          {addr.addressLine2 && <p className="text-xs text-slate-500">{addr.addressLine2}</p>}
                          <p className="text-xs text-slate-500">
                            {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                        </div>
                        {selection === addr._id && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                      </div>
                    </div>
                  ))}

                  {/* Add New Address */}
                  <div className={`rounded-xl border-2 transition-all duration-150 ${
                    selection === 'new' ? 'border-primary' : 'border-dashed border-slate-300'
                  }`}>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-600 hover:text-slate-800 transition-colors"
                      onClick={() => {
                        const next = !showNewForm;
                        setShowNewForm(next);
                        if (next) { setSelection('new'); setNewForm(emptyForm()); setNewFormErrors({}); }
                        else { setSelection('default'); }
                      }}
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Use a Different Address
                      </span>
                      {showNewForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {showNewForm && (
                      <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                            Label <span className="text-slate-400 font-normal normal-case">(optional)</span>
                          </label>
                          <input type="text" value={newForm.label}
                            onChange={e => setNewForm(p => ({ ...p, label: e.target.value }))}
                            placeholder="e.g. Warehouse, Site Office"
                            className={inputCls()} />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                            Address Line 1 <span className="text-red-400">*</span>
                          </label>
                          <input type="text" value={newForm.addressLine1}
                            onChange={e => { setNewForm(p => ({ ...p, addressLine1: e.target.value })); setNewFormErrors(p => ({ ...p, addressLine1: undefined })); }}
                            placeholder="Building, Street"
                            className={inputCls(newFormErrors.addressLine1)} />
                          {newFormErrors.addressLine1 && <p className="text-xs text-red-500 mt-1">{newFormErrors.addressLine1}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Address Line 2</label>
                          <input type="text" value={newForm.addressLine2}
                            onChange={e => setNewForm(p => ({ ...p, addressLine2: e.target.value }))}
                            placeholder="Area, Landmark (optional)"
                            className={inputCls()} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                              City <span className="text-red-400">*</span>
                            </label>
                            <input type="text" value={newForm.city}
                              onChange={e => { setNewForm(p => ({ ...p, city: e.target.value })); setNewFormErrors(p => ({ ...p, city: undefined })); }}
                              className={inputCls(newFormErrors.city)} />
                            {newFormErrors.city && <p className="text-xs text-red-500 mt-1">{newFormErrors.city}</p>}
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                              State <span className="text-red-400">*</span>
                            </label>
                            <input type="text" value={newForm.state}
                              onChange={e => { setNewForm(p => ({ ...p, state: e.target.value })); setNewFormErrors(p => ({ ...p, state: undefined })); }}
                              className={inputCls(newFormErrors.state)} />
                            {newFormErrors.state && <p className="text-xs text-red-500 mt-1">{newFormErrors.state}</p>}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
                              Pincode <span className="text-red-400">*</span>
                            </label>
                            <input type="text" value={newForm.pincode} maxLength={6}
                              onChange={e => { setNewForm(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '') })); setNewFormErrors(p => ({ ...p, pincode: undefined })); }}
                              className={inputCls(newFormErrors.pincode)} />
                            {newFormErrors.pincode && <p className="text-xs text-red-500 mt-1">{newFormErrors.pincode}</p>}
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Country</label>
                            <input type="text" value={newForm.country}
                              onChange={e => setNewForm(p => ({ ...p, country: e.target.value }))}
                              className={inputCls()} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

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
                disabled={!isReadyToOrder() || loading || addrLoading}
                className="w-full gradient-brand text-white font-semibold py-3 rounded-xl shadow-brand hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Placing Order…' : 'Place Order'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
