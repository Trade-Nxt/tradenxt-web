import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import Header from '@/components/Header';
import axios from 'axios';
import { Plus, Minus, ShoppingCart, ChevronRight, ChevronLeft } from 'lucide-react';
import { useNotification } from '@/hooks/useNotification';

interface Product {
  _id: string;
  name: string;
  sku: string;
  description: string;
  brand: string;
  category: {
    _id: string;
    categoryId: string;
    level1MainCategory: string;
    level2SubCategory: string;
    level3ProductType: string;
    hsnCode: string;
  };
  images: { url: string; alt?: string }[];
  customPrice: number;
  basePrice: number;
  gstRate: number;
  hsnCode: string;
  unit: string;
  minOrderQty: number;
  stockStatus: string;
  inStock: boolean;
  specifications?: Array<{ name: string; value: string; unit?: string }>;
}

export default function ProductDetailPage() {
  const { notify, NotificationBanner } = useNotification();
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { user } = useAuthStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const canSeePrices = user?.userType === 'central_admin' ||
    user?.role === 'super_admin' || user?.role === 'central_admin';

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const getApiUrl = () => {
    if (import.meta.env.VITE_API_BASE_URL) {
      return import.meta.env.VITE_API_BASE_URL;
    }
    if (import.meta.env.DEV) {
      return '/api/v1';
    }
    return 'https://tradenxt-server.azurewebsites.net/api/v1';
  };

  const fetchProduct = async () => {
    try {
      const storage = localStorage.getItem('auth-storage');
      const token = storage ? JSON.parse(storage).state?.token : '';
      
      const res = await axios.get(`${getApiUrl()}/catalog/products`, {
        params: { limit: 1000 },
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const foundProduct = res.data.products?.find((p: Product) => p._id === id);
      if (foundProduct) {
        setProduct(foundProduct);
        setQuantity(foundProduct.minOrderQty);
      }
    } catch (err) {
      console.error('Failed to load product:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (product) {
      addItem(product, quantity);
      notify.success(`${product.name} added to requisition!`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading product...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-red-600 text-lg mb-4">Product not found</div>
            <button
              onClick={() => navigate('/products')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Back to Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {NotificationBanner}
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
          <button onClick={() => navigate('/home')} className="hover:text-blue-600">Home</button>
          <ChevronRight className="w-4 h-4" />
          {product.category && (
            <>
              <span>{product.category.level1MainCategory}</span>
              <ChevronRight className="w-4 h-4" />
              <span>{product.category.level2SubCategory}</span>
              <ChevronRight className="w-4 h-4" />
              <span>{product.category.level3ProductType}</span>
              <ChevronRight className="w-4 h-4" />
            </>
          )}
          <span className="text-gray-900 font-medium">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Image Gallery */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            {/* Main Image */}
            <div className="relative aspect-square bg-gray-50 rounded-lg flex items-center justify-center mb-4">
              {product.images && product.images.length > 0 ? (
                <>
                  <img
                    src={product.images[selectedImageIndex]?.url}
                    alt={product.images[selectedImageIndex]?.alt || product.name}
                    className="w-full h-full object-contain p-4"
                  />
                  {product.images.length > 1 && (
                    <>
                      <button
                        onClick={() => setSelectedImageIndex((prev) => (prev - 1 + product!.images.length) % product!.images.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white border border-gray-200 rounded-full p-1.5 shadow-sm"
                      >
                        <ChevronLeft className="w-5 h-5 text-gray-700" />
                      </button>
                      <button
                        onClick={() => setSelectedImageIndex((prev) => (prev + 1) % product!.images.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white border border-gray-200 rounded-full p-1.5 shadow-sm"
                      >
                        <ChevronRight className="w-5 h-5 text-gray-700" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-gray-400">
                  <svg className="w-20 h-20 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm">No Image</span>
                </div>
              )}
            </div>

            {/* Thumbnail Strip */}
            {product.images && product.images.length > 1 && (
              <div className="flex gap-2 justify-center">
                {product.images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`w-16 h-16 rounded-lg border-2 overflow-hidden flex-shrink-0 transition-all ${
                      index === selectedImageIndex
                        ? 'border-blue-600 ring-1 ring-blue-600'
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.alt || `${product.name} ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-3">{product.name}</h1>
            
            <div className="flex items-center gap-4 mb-4 text-sm text-gray-500">
              <span>SKU: {product.sku}</span>
              {product.brand && <span>Brand: {product.brand}</span>}
            </div>

            <div className="mb-6">
              {product.inStock ? (
                <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded text-sm font-medium">In Stock</span>
              ) : (
                <span className="inline-block bg-red-100 text-red-700 px-3 py-1 rounded text-sm font-medium">Out of Stock</span>
              )}
            </div>

            <div className="mb-6 pb-6 border-b border-gray-200">
              {canSeePrices && product.mrp && product.mrp > product.customPrice && (
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm text-gray-400 line-through">MRP ₹{product.mrp.toLocaleString()}</span>
                  <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    {Math.round(((product.mrp - product.customPrice) / product.mrp) * 100)}% off
                  </span>
                </div>
              )}
              <span className="text-4xl font-bold text-gray-900">{canSeePrices ? `₹${product.customPrice.toLocaleString()}` : '***'}</span>
              <div className="text-sm text-gray-500 mt-2">
                <span>{product.unit}</span>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Quantity (Min: {product.minOrderQty})
              </label>
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-gray-300 rounded-lg">
                  <button
                    onClick={() => setQuantity(Math.max(product.minOrderQty, quantity - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(product.minOrderQty, parseInt(e.target.value) || product.minOrderQty))}
                    className="w-20 text-center border-x border-gray-300 py-2 font-medium"
                    min={product.minOrderQty}
                  />
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <span className="text-sm text-gray-500">
                  Total: <span className="font-semibold text-gray-900">{canSeePrices ? `₹${(product.customPrice * quantity).toLocaleString()}` : '***'}</span>
                </span>
              </div>
            </div>

            <button
              onClick={handleAddToCart}
              disabled={!product.inStock}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-5 h-5" />
              Add to Requisition
            </button>

            {product.description && (
              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-gray-700 leading-relaxed">{product.description}</p>
              </div>
            )}

            <div className="mt-6 pt-6 border-t border-gray-200">
              <h2 className="text-lg font-bold text-gray-900 mb-3">Product Details</h2>
              
              {product.specifications && product.specifications.length > 0 && (
                <table className="w-full text-sm mb-4">
                  <tbody>
                    {product.specifications.map((spec, index) => (
                      <tr key={index} className="border-b border-gray-200">
                        <td className="py-2 text-gray-500">{spec.name}</td>
                        <td className="py-2 text-gray-900 font-medium text-right">
                          {spec.value} {spec.unit || ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div className="space-y-2 text-sm">
                <p className="text-gray-500">
                  Category: <span className="text-gray-900 font-medium">
                    {product.category.level1MainCategory} &gt; {product.category.level2SubCategory} &gt; {product.category.level3ProductType}
                  </span>
                </p>
                <p className="text-gray-500">
                  HSN Code: <span className="text-gray-900 font-medium font-mono">{product.category.hsnCode}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
