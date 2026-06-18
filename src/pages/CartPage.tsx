import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ShoppingCart, ShoppingBag, Package, Shield, Truck, ArrowRight, Tag } from 'lucide-react';

export default function CartPage() {
  const { items, removeItem, updateQuantity, getSubtotal, getTax, getGrandTotal, clearCart } = useCartStore();
  const { isBranchUser } = useAuthStore();
  const navigate = useNavigate();
  const isBranch = isBranchUser();

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <ShoppingCart className="w-10 h-10 text-slate-300" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Your requisition is empty</h2>
          <p className="text-slate-500 mb-6 text-sm">Browse our catalog to add items to your requisition</p>
          <Link to="/products" className="inline-flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:shadow-lg">
            <ShoppingBag className="w-4 h-4" /> Browse Catalog
          </Link>
        </div>
      </div>
    );
  }

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchase Requisition</h1>
          <p className="text-sm text-slate-500 mt-0.5">{items.length} product{items.length > 1 ? 's' : ''} · {totalItems} item{totalItems > 1 ? 's' : ''} total</p>
        </div>
        <button
          onClick={clearCart}
          className="text-sm text-rose-500 hover:text-rose-600 font-medium hover:underline transition-colors"
        >
          Clear All
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-3">
          {/* Column Headers */}
          <div className="hidden md:grid grid-cols-12 gap-4 px-5 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
            <div className="col-span-5">Product</div>
            <div className="col-span-2 text-center">Price</div>
            <div className="col-span-2 text-center">Quantity</div>
            <div className="col-span-2 text-right">Total</div>
            <div className="col-span-1"></div>
          </div>

          {items.map(item => (
            <div key={item._id} className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300 p-5">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* Product Info */}
                <div className="col-span-5 flex gap-4 items-start">
                  <div className="w-20 h-20 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-contain p-1" />
                    ) : (
                      <Package className="w-8 h-8 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900 text-sm">{item.name}</h3>
                    {item.brand && <p className="text-xs text-slate-500 mt-0.5">{item.brand}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">SKU: {item.sku || 'N/A'}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <Tag className="w-2.5 h-2.5" /> GST {item.gstRate || 18}%
                      </span>
                      {item.category && (
                        <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{item.category}</span>
                      )}
                      {item.unit && (
                        <span className="text-[10px] text-slate-400">Min: {item.minOrderQty || 1} {item.unit}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Unit Price */}
                <div className="col-span-2 text-center">
                  <p className="text-sm font-bold text-slate-900">{isBranch ? '***' : `₹${(item.customPrice || 0).toLocaleString('en-IN')}`}</p>
                  {item.mrp && Number(item.mrp) > 0 && Number(item.mrp) > (item.customPrice || 0) && !isBranch && (
                    <p className="text-[10px] text-slate-400 line-through">₹{item.mrp.toLocaleString('en-IN')}</p>
                  )}
                  {item.mrp && Number(item.mrp) > 0 && Number(item.mrp) > (item.customPrice || 0) && !isBranch && (
                    <p className="text-[10px] text-emerald-600 font-medium">{Math.round((1 - (item.customPrice || 0) / item.mrp) * 100)}% off</p>
                  )}
                </div>

                {/* Quantity */}
                <div className="col-span-2 flex items-center justify-center">
                  <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <button
                      onClick={() => updateQuantity(item._id, Math.max(item.minOrderQty || 1, item.quantity - 1))}
                      className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-600"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center font-semibold text-sm text-slate-900 border-x border-slate-200">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="w-9 h-9 flex items-center justify-center hover:bg-slate-100 transition-colors text-slate-600"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Line Total */}
                <div className="col-span-2 text-right">
                  <p className="text-base font-bold text-slate-900">{isBranch ? '***' : `₹${((item.customPrice || 0) * item.quantity).toLocaleString('en-IN')}`}</p>
                </div>

                {/* Remove */}
                <div className="col-span-1 text-right">
                  <button
                    onClick={() => removeItem(item._id)}
                    className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Continue Shopping */}
          <div className="pt-2">
            <Link to="/products" className="inline-flex items-center gap-2 text-sm text-primary font-semibold hover:underline">
              <ShoppingBag className="w-4 h-4" /> Continue Browsing
            </Link>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          {/* Summary Card */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6 sticky top-20">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Order Summary</h2>

            {/* Line items summary */}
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
                <span>Grand Total</span>
                <span>{isBranch ? '***' : `₹${getGrandTotal().toLocaleString('en-IN')}`}</span>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={() => navigate('/checkout')}
              className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3.5 rounded-xl transition-all hover:shadow-lg text-sm"
            >
              Proceed to Checkout <ArrowRight className="w-4 h-4" />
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
                  <p className="text-xs font-semibold text-slate-800">Secure Ordering</p>
                  <p className="text-[10px] text-slate-400">Enterprise-grade security</p>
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
