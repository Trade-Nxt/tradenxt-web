import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, MapPin, Plus, Minus, Trash2, CheckCircle2, ChevronDown, ChevronUp, Building2, ArrowLeft, Package, Shield, Truck, CreditCard, Tag } from 'lucide-react';
import { useCartStore } from '../stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { orderService, ShippingAddressOverride } from '../services/orderService';
import { savedAddressService, SavedAddress } from '../services/savedAddressService';
import api from '@/services/api';

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry',
];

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

type Selection = 'default' | string | 'new';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, clearCart, removeItem, updateQuantity, getSubtotal, getTax, getGrandTotal } = useCartStore();
  const { isBranchUser, user } = useAuthStore();
  const isBranch = isBranchUser();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [addrLoading, setAddrLoading] = useState(true);
  const [branchShipTo, setBranchShipTo] = useState<any>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selection, setSelection] = useState<Selection>('default');
  const [newForm, setNewForm] = useState<NewAddressForm>(emptyForm());
  const [newFormErrors, setNewFormErrors] = useState<Partial<NewAddressForm>>({});
  const [showNewForm, setShowNewForm] = useState(false);
  const [isBrandedCustomer, setIsBrandedCustomer] = useState(false);
  const [deliveryRecipientName, setDeliveryRecipientName] = useState('');

  const orderInitiated = useRef(false);
  const branchId = (user?.branchId as any)?._id || user?.branchId || '';
  const customerId = (user?.customerId as any)?._id || user?.customerId || '';
  const scopeId = branchId || customerId;
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    if (items.length === 0) { navigate('/home'); return; }
    // Always fetch branding status — does not depend on scopeId
    api.get('/customers/my-branding-status').then(r => {
      console.log('[Checkout] branding-status response:', r.data);
      if (r.data?.useCustomBranding === true) setIsBrandedCustomer(true);
    }).catch(err => console.error('[Checkout] branding-status failed:', err?.response?.status, err?.response?.data || err?.message));
    if (!scopeId) { setAddrLoading(false); return; }
    const addrEndpoint = branchId
      ? savedAddressService.getSavedAddresses(branchId)
      : savedAddressService.getSavedAddresses(customerId, true);
    Promise.all([
      api.get('/customers/my-addresses').then(r => r.data),
      addrEndpoint,
    ]).then(([addrRes, saved]) => {
      const shipTo = addrRes?.shipToAddress || null;
      setBranchShipTo(shipTo);
      setSavedAddresses(saved);
      if (!shipTo?.addressLine1) {
        if (saved.length > 0) setSelection(saved[0]._id);
        else { setSelection('new'); setShowNewForm(true); }
      }
    }).catch(console.error).finally(() => setAddrLoading(false));
  }, [scopeId, items.length]);

  const getShippingOverride = (): ShippingAddressOverride | undefined => {
    if (selection === 'default') return undefined;
    if (selection === 'new') {
      return { addressLine1: newForm.addressLine1, addressLine2: newForm.addressLine2 || undefined, city: newForm.city, state: newForm.state, pincode: newForm.pincode, country: newForm.country, label: newForm.label || undefined };
    }
    const saved = savedAddresses.find(a => a._id === selection);
    if (!saved) return undefined;
    return { addressLine1: saved.addressLine1, addressLine2: saved.addressLine2 || undefined, city: saved.city, state: saved.state, pincode: saved.pincode, country: saved.country, label: saved.label };
  };

  const validateNewForm = (): boolean => {
    const e: Partial<NewAddressForm> = {};
    if (!newForm.addressLine1.trim()) e.addressLine1 = 'Required';
    if (!newForm.city.trim()) e.city = 'Required';
    if (!newForm.state.trim()) e.state = 'Required';
    if (!PINCODE_REGEX.test(newForm.pincode)) e.pincode = 'Invalid 6-digit pincode';
    setNewFormErrors(e);
    return Object.keys(e).length === 0;
  };

  const isReadyToOrder = (): boolean => {
    if (isBrandedCustomer && !deliveryRecipientName.trim()) return false;
    if (selection === 'default') return !!branchShipTo?.addressLine1;
    if (selection === 'new') return !!newForm.addressLine1.trim() && !!newForm.city.trim() && !!newForm.state.trim() && PINCODE_REGEX.test(newForm.pincode);
    return !!savedAddresses.find(a => a._id === selection);
  };

  const placeOrder = async () => {
    if (isBrandedCustomer && !deliveryRecipientName.trim()) {
      setError('Delivery Recipient Name is required');
      return;
    }
    if (selection === 'new' && !validateNewForm()) return;
    if (orderInitiated.current) return;
    orderInitiated.current = true;
    setLoading(true);
    setError('');
    try {
      const orderItems = items.map(item => ({ productId: item._id, quantity: item.quantity }));
      const override = getShippingOverride();
      const response = await orderService.createOrder(
        orderItems,
        undefined,
        override,
        isBrandedCustomer ? deliveryRecipientName.trim() : undefined
      );
      const orderId = response.order?._id || response._id;
      clearCart();
      navigate(`/orders/${orderId}`, { state: { orderCreated: true } });
    } catch (err: any) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to place order');
      setLoading(false);
      orderInitiated.current = false;
    }
  };

  const inputCls = (err?: string) =>
    `w-full border rounded-xl px-4 py-2.5 text-sm outline-none transition-all focus:ring-0 focus:outline-none ${
      err ? 'border-red-300 bg-red-50/50 focus:border-red-400' : 'border-slate-200 focus:border-primary bg-white'
    }`;

  const cardCls = (active: boolean) =>
    `relative rounded-xl border-2 p-4 cursor-pointer transition-all duration-200 ${
      active ? 'border-primary bg-primary/5 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
    }`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center max-w-md">
          <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-5" />
          <p className="text-lg font-bold text-slate-900 mb-1">Processing your order...</p>
          <p className="text-sm text-slate-500">Please wait while we submit your purchase order</p>
          {isBranchUser() && (
            <div className="mt-5 bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-xl flex items-start gap-3 text-left">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Approval Required</p>
                <p className="text-xs mt-0.5">Your PO will be sent to the admin for approval.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/cart')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
          <p className="text-sm text-slate-500">{items.length} product{items.length > 1 ? 's' : ''} · {totalItems} item{totalItems > 1 ? 's' : ''}</p>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex items-start gap-2 text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">

          {/* Order Items */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <Package className="w-5 h-5 text-slate-400" />
              <h2 className="text-base font-bold text-slate-900">Order Items ({items.length})</h2>
            </div>
            <div className="space-y-3">
              {items.map(item => (
                <div key={item._id} className="flex gap-4 p-4 rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-sm transition-all">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden" style={{width:'72px',height:'72px'}}>
                    {item.image
                      ? <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1" />
                      : <Package className="w-7 h-7 text-slate-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-sm text-slate-900">{item.name}</h3>
                    {item.brand && <p className="text-xs text-slate-500 mt-0.5">{item.brand}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">SKU: {item.sku || 'N/A'}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{isBranch ? '***' : `₹${(item.customPrice || 0).toLocaleString('en-IN')}`}</span>
                      {item.mrp && item.mrp > (item.customPrice || 0) && !isBranch && (
                        <span className="text-[10px] text-slate-400 line-through">₹{item.mrp.toLocaleString('en-IN')}</span>
                      )}
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full font-medium">
                        <Tag className="w-2.5 h-2.5 inline mr-0.5" />GST {item.gstRate || 18}%
                      </span>
                      {item.category && <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{item.category}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between gap-1">
                    <button onClick={() => removeItem(item._id)} className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                      <button onClick={() => updateQuantity(item._id, Math.max(item.minOrderQty || 1, item.quantity - 1))} className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 text-slate-600">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold border-x border-slate-200">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item._id, item.quantity + 1)} className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 text-slate-600">
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{isBranch ? '***' : `₹${((item.customPrice || 0) * item.quantity).toLocaleString('en-IN')}`}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <MapPin className="w-5 h-5 text-slate-400" />
              <h2 className="text-base font-bold text-slate-900">Delivery Address</h2>
            </div>

            {addrLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {branchShipTo?.addressLine1 ? (
                  <div className={cardCls(selection === 'default')} onClick={() => { setSelection('default'); setShowNewForm(false); }}>
                    <div className="flex items-start gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 ${selection === 'default' ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                        {selection === 'default' && <div className="w-2 h-2 bg-white rounded-full m-auto mt-0.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Building2 className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-xs font-bold text-slate-800">{branchId ? 'Branch Default' : 'Default Address'}</span>
                          <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">Default</span>
                        </div>
                        <p className="text-xs text-slate-600">{branchShipTo.addressLine1}</p>
                        {branchShipTo.addressLine2 && <p className="text-xs text-slate-500">{branchShipTo.addressLine2}</p>}
                        <p className="text-xs text-slate-500">{branchShipTo.city}, {branchShipTo.state} — {branchShipTo.pincode}</p>
                      </div>
                      {selection === 'default' && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700">No default ship-to address set. Please select or enter an address below.</p>
                  </div>
                )}

                {savedAddresses.map(addr => (
                  <div key={addr._id} className={cardCls(selection === addr._id)} onClick={() => { setSelection(addr._id); setShowNewForm(false); }}>
                    <div className="flex items-start gap-3">
                      <div className={`w-4 h-4 rounded-full border-2 flex-shrink-0 mt-0.5 ${selection === addr._id ? 'border-primary bg-primary' : 'border-slate-300'}`}>
                        {selection === addr._id && <div className="w-2 h-2 bg-white rounded-full m-auto mt-0.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-800 mb-0.5">{addr.label || `${addr.city} Address`}</p>
                        <p className="text-xs text-slate-600">{addr.addressLine1}</p>
                        {addr.addressLine2 && <p className="text-xs text-slate-500">{addr.addressLine2}</p>}
                        <p className="text-xs text-slate-500">{addr.city}, {addr.state} — {addr.pincode}</p>
                      </div>
                      {selection === addr._id && <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0" />}
                    </div>
                  </div>
                ))}

                {/* New Address */}
                <div className={`rounded-xl border-2 transition-all ${selection === 'new' ? 'border-primary' : 'border-dashed border-slate-300'}`}>
                  <button type="button" className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-600 hover:text-slate-800 transition-colors"
                    onClick={() => { const next = !showNewForm; setShowNewForm(next); if (next) { setSelection('new'); setNewForm(emptyForm()); setNewFormErrors({}); } else setSelection('default'); }}>
                    <span className="flex items-center gap-2"><Plus className="w-4 h-4" /> Use a Different Address</span>
                    {showNewForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {showNewForm && (
                    <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Label <span className="text-slate-400 font-normal">(optional)</span></label>
                        <input type="text" value={newForm.label} onChange={e => setNewForm(p => ({ ...p, label: e.target.value }))} placeholder="e.g. Warehouse, Site Office" className={inputCls()} />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Address Line 1 <span className="text-red-400">*</span></label>
                        <input type="text" value={newForm.addressLine1} onChange={e => { setNewForm(p => ({ ...p, addressLine1: e.target.value })); setNewFormErrors(p => ({ ...p, addressLine1: undefined })); }} placeholder="Building, Street" className={inputCls(newFormErrors.addressLine1)} />
                        {newFormErrors.addressLine1 && <p className="text-xs text-red-500 mt-1">{newFormErrors.addressLine1}</p>}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Address Line 2</label>
                        <input type="text" value={newForm.addressLine2} onChange={e => setNewForm(p => ({ ...p, addressLine2: e.target.value }))} placeholder="Area, Landmark" className={inputCls()} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">City <span className="text-red-400">*</span></label>
                          <input type="text" value={newForm.city} onChange={e => { setNewForm(p => ({ ...p, city: e.target.value })); setNewFormErrors(p => ({ ...p, city: undefined })); }} className={inputCls(newFormErrors.city)} />
                          {newFormErrors.city && <p className="text-xs text-red-500 mt-1">{newFormErrors.city}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">State <span className="text-red-400">*</span></label>
                          <select value={newForm.state} onChange={e => { setNewForm(p => ({ ...p, state: e.target.value })); setNewFormErrors(p => ({ ...p, state: undefined })); }} className={inputCls(newFormErrors.state)}>
                            <option value="">Select state</option>
                            {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                          {newFormErrors.state && <p className="text-xs text-red-500 mt-1">{newFormErrors.state}</p>}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Pincode <span className="text-red-400">*</span></label>
                          <input type="text" value={newForm.pincode} maxLength={6} onChange={e => { setNewForm(p => ({ ...p, pincode: e.target.value.replace(/\D/g, '') })); setNewFormErrors(p => ({ ...p, pincode: undefined })); }} className={inputCls(newFormErrors.pincode)} />
                          {newFormErrors.pincode && <p className="text-xs text-red-500 mt-1">{newFormErrors.pincode}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Country</label>
                          <input type="text" value={newForm.country} onChange={e => setNewForm(p => ({ ...p, country: e.target.value }))} className={inputCls()} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Delivery Recipient Name — branded customers only */}
          {isBrandedCustomer && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6">
              <div className="flex items-center gap-2 mb-4">
                <Building2 className="w-5 h-5 text-slate-400" />
                <h2 className="text-base font-bold text-slate-900">Delivery Recipient</h2>
              </div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Deliver To (Recipient Name) <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={deliveryRecipientName}
                onChange={e => setDeliveryRecipientName(e.target.value)}
                placeholder="e.g. XYZ Corp"
                className={inputCls(isBrandedCustomer && !deliveryRecipientName.trim() && error ? 'Required' : undefined)}
              />
              <p className="text-[11px] text-slate-400 mt-1.5">This name will appear on the Delivery Challan as the recipient.</p>
            </div>
          )}
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-6 sticky top-20">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Payment Summary</h2>

            {/* Line items */}
            <div className="space-y-2 mb-4 pb-4 border-b border-slate-100">
              {items.map(item => (
                <div key={item._id} className="flex justify-between text-xs text-slate-500">
                  <span className="truncate flex-1 mr-2">{item.name} × {item.quantity}</span>
                  <span className="font-medium text-slate-700">{isBranch ? '***' : `₹${((item.customPrice || 0) * item.quantity).toLocaleString('en-IN')}`}</span>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="space-y-2.5 mb-5">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Subtotal ({totalItems} items)</span>
                <span className="font-semibold">{isBranch ? '***' : `₹${getSubtotal().toLocaleString('en-IN')}`}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>Tax (GST)</span>
                <span className="font-semibold">{isBranch ? '***' : `₹${getTax().toLocaleString('en-IN')}`}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-600">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-600">Free</span>
              </div>
              <div className="border-t border-slate-200 pt-3 flex justify-between font-bold text-lg text-slate-900">
                <span>Total</span>
                <span>{isBranch ? '***' : `₹${getGrandTotal().toLocaleString('en-IN')}`}</span>
              </div>
            </div>

            {isBranchUser() && (
              <div className="bg-amber-50 border border-amber-200 text-amber-700 px-3 py-2.5 rounded-xl mb-4 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <p className="text-[11px]"><span className="font-semibold">Approval Required</span> — PO needs admin approval.</p>
              </div>
            )}

            <button
              onClick={placeOrder}
              disabled={!isReadyToOrder() || loading || addrLoading}
              className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3.5 rounded-xl transition-all hover:shadow-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-slate-800 disabled:hover:text-white"
            >
              <CreditCard className="w-4 h-4" /> Place Order
            </button>
          </div>

          {/* Trust Badges */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Shield className="w-4 h-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800">Secure Checkout</p>
                  <p className="text-[10px] text-slate-400">256-bit encrypted</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Truck className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800">Fast Delivery</p>
                  <p className="text-[10px] text-slate-400">Consolidated daily dispatch</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-violet-50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package className="w-4 h-4 text-violet-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800">Quality Assured</p>
                  <p className="text-[10px] text-slate-400">Verified vendors only</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
