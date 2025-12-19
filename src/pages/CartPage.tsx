import { useCartStore } from '@/stores/cartStore'
import { Link, useNavigate } from 'react-router-dom'
import { Trash2, Plus, Minus } from 'lucide-react'
import Header from '@/components/Header'

export default function CartPage() {
  const { items, removeItem, updateQuantity, getSubtotal, getTax, getGrandTotal } = useCartStore()
  const navigate = useNavigate()

  if (items.length === 0) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-brand-navy mb-4">Your cart is empty</h2>
            <Link to="/home" className="bg-brand-blue hover:bg-blue-700 text-white px-6 h-10 rounded-lg font-semibold inline-flex items-center transition-colors duration-150">
              Continue Procuring
            </Link>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="min-h-screen">
        <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Shopping Cart</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            {items.map(item => (
              <div key={item._id} className="bg-white border border-slate-200 p-4 rounded-lg mb-3 flex gap-4">
                <div className="w-20 h-20 bg-slate-50 rounded-md flex items-center justify-center flex-shrink-0">
                  {item.image ? (
                    <img src={item.image} alt={item.name} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-3xl">📦</span>
                  )}
                </div>
                
                <div className="flex-1">
                  <h3 className="font-semibold text-brand-navy">{item.name}</h3>
                  <p className="text-sm text-slate-500">SKU: {item.sku}</p>
                  <p className="text-sm text-slate-500">Unit: {item.unit}</p>
                  <p className="text-lg font-bold text-brand-navy mt-2">₹{item.customPrice.toLocaleString()}</p>
                  <span className="text-xs bg-success-50 text-success-700 px-2 py-1 rounded font-medium">GST: {item.gstRate}%</span>
                </div>
                
                <div className="flex flex-col items-end justify-between">
                  <button onClick={() => removeItem(item._id)} className="text-slate-400 hover:text-error-600 transition-colors duration-150">
                    <Trash2 className="w-5 h-5" />
                  </button>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => updateQuantity(item._id, Math.max(item.minOrderQty, item.quantity - 1))}
                      className="w-8 h-8 border border-slate-300 rounded-md flex items-center justify-center hover:bg-slate-100 transition-colors duration-150 text-slate-700"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center font-semibold text-brand-navy">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      className="w-8 h-8 border border-slate-300 rounded-md flex items-center justify-center hover:bg-slate-100 transition-colors duration-150 text-slate-700"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <p className="font-bold text-lg text-brand-navy">₹{(item.customPrice * item.quantity).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
          
          {/* Cart Summary */}
          <div className="lg:col-span-1">
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-lg sticky top-20">
              <h2 className="text-xl font-semibold text-brand-navy mb-4">Order Summary</h2>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-slate-700">
                  <span>Subtotal</span>
                  <span className="font-semibold">₹{getSubtotal().toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Tax (GST)</span>
                  <span className="font-semibold">₹{getTax().toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-300 pt-3 flex justify-between font-bold text-lg text-brand-navy">
                  <span>Grand Total</span>
                  <span>₹{getGrandTotal().toLocaleString()}</span>
                </div>
              </div>
              
              <button 
                onClick={() => navigate('/checkout')}
                className="w-full bg-brand-gold hover:bg-warning-600 text-brand-navy font-semibold h-12 rounded-lg transition-colors duration-150"
              >
                Place Order
              </button>
              
              <Link to="/home" className="block text-center text-brand-blue hover:text-blue-700 mt-4 text-sm font-medium transition-colors duration-150">
                Continue Procuring
              </Link>
            </div>
          </div>
        </div>
        </div>
      </div>
    </>
  )
}
