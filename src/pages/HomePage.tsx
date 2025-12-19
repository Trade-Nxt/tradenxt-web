import { useCartStore } from '@/stores/cartStore'
import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Header from '@/components/Header'
import CategoryNav from '@/components/CategoryNav'

interface Category {
  _id: string;
  name: string;
  productCount: number;
}

export default function HomePage() {
  const navigate = useNavigate()
  const { addItem, items } = useCartStore()
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const [showOptionsDialog, setShowOptionsDialog] = useState(false)
  const [addedProduct, setAddedProduct] = useState<any>(null)
  const [quantities, setQuantities] = useState<{[key: string]: number}>({})

  const categories = useMemo(() => {
    const categoryMap = new Map<string, Category>();
    products.forEach(p => {
      if (p.category) {
        const catId = p.category._id;
        if (!categoryMap.has(catId)) {
          categoryMap.set(catId, {
            _id: p.category._id,
            name: p.category.name,
            productCount: 1
          });
        } else {
          const cat = categoryMap.get(catId)!;
          cat.productCount++;
        }
      }
    });
    return Array.from(categoryMap.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (!selectedCategory) return products;
    return products.filter(p => p.category?._id === selectedCategory);
  }, [products, selectedCategory]);

  const handleAddToCart = (e: React.MouseEvent, product: any) => {
    e.stopPropagation()
    const qty = quantities[product._id] || 1
    setAddedProduct({...product, quantity: qty})
    setShowDialog(true)
  }

  const handleConfirmation = () => {
    addItem(addedProduct, addedProduct.quantity)
    setShowDialog(false)
    setShowOptionsDialog(true)
  }

  const handleCancel = () => {
    setShowDialog(false)
    setAddedProduct(null)
  }

  const updateQuantity = (productId: string, qty: number) => {
    setQuantities(prev => ({...prev, [productId]: Math.max(1, qty)}))
  }

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const storage = localStorage.getItem('auth-storage')
        const token = storage ? JSON.parse(storage).state?.token : ''
        
        const res = await axios.get('http://localhost:5000/api/v1/catalog/products', {
          headers: { Authorization: `Bearer ${token}` }
        })
        
        setProducts(res.data.products || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading products...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Header />
      <CategoryNav 
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">
          {selectedCategory 
            ? categories.find(c => c._id === selectedCategory)?.name 
            : 'All Products'}
          <span className="text-slate-500 text-base font-normal ml-2">({filteredProducts.length})</span>
        </h1>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredProducts.map(p => (
            <div 
              key={p._id} 
              className="bg-white rounded-lg border border-slate-200 overflow-hidden hover:border-slate-300 hover:shadow-hover hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
              onClick={() => navigate(`/product/${p._id}`)}
            >
              <div className="aspect-square bg-slate-50 flex items-center justify-center p-3">
                <img 
                  src={p.images?.[0] || 'https://m.media-amazon.com/images/I/61Qe0euJJZL.jpg'} 
                  alt={p.name} 
                  className="w-full h-full object-contain" 
                />
              </div>
              
              <div className="p-3">
                <h3 className="text-sm font-medium text-brand-navy mb-2 line-clamp-2 min-h-[40px]">
                  {p.name}
                </h3>
                
                <div className="mb-2">
                  <span className="text-xl font-bold text-brand-navy">₹{p.customPrice?.toLocaleString()}</span>
                </div>
                
                <div className="mb-3">
                  {p.inStock ? (
                    <span className="inline-block text-xs font-medium text-success-700 bg-success-50 px-2 py-1 rounded">In Stock</span>
                  ) : (
                    <span className="inline-block text-xs font-medium text-error-700 bg-error-50 px-2 py-1 rounded">Out of Stock</span>
                  )}
                </div>
                
                <button 
                  onClick={(e) => handleAddToCart(e, p)}
                  className="w-full bg-brand-gold hover:bg-warning-600 text-brand-navy font-semibold h-10 rounded-md transition-colors duration-150 text-sm disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed" 
                  disabled={!p.inStock}
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
      
      {showDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold mb-2">Add to Cart?</h3>
            <p className="text-gray-600 mb-4">
              Do you want to add {addedProduct?.quantity} x {addedProduct?.name} to your cart?
            </p>
            <div className="flex gap-2">
              <button 
                onClick={handleCancel}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded"
              >
                No
              </button>
              <button 
                onClick={handleConfirmation}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showOptionsDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold mb-2">What's next?</h3>
            <p className="text-gray-600 mb-4">
              Choose what you'd like to do next.
            </p>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowOptionsDialog(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded"
              >
                Continue Shopping
              </button>
              <button 
                onClick={() => { setShowOptionsDialog(false); navigate('/cart'); }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded"
              >
                View Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
