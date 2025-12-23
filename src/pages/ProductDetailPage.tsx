import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import Header from '@/components/Header';
import axios from 'axios';
import { Plus, Minus, ShoppingCart } from 'lucide-react';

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
  images: string[];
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
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchProduct();
  }, [id]);

  const fetchProduct = async () => {
    try {
      const storage = localStorage.getItem('auth-storage');
      const token = storage ? JSON.parse(storage).state?.token : '';
      
      const res = await axios.get('http://localhost:5000/api/v1/catalog/products', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const foundProduct = res.data.products?.find((p: Product) => p._id === id);
      if (foundProduct) {
        setProduct(foundProduct);
        setQuantity(foundProduct.minOrderQty);
      } else {
        setError('Product not found');
      }
    } catch (err) {
      setError('Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (product) {
      addItem(product, quantity);
      alert(`${product.name} added to cart!`);
    }
  };

  const incrementQuantity = () => {
    setQuantity(prev => prev + 1);
  };

  const decrementQuantity = () => {
    if (product) {
      setQuantity(prev => Math.max(product.minOrderQty, prev - 1));
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading product...</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="text-error-600 text-lg mb-4">{error || 'Product not found'}</div>
            <button
              onClick={() => navigate('/home')}
              className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150 inline-flex items-center"
            >
              Back to Products
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Breadcrumb */}
          <div className="text-sm text-slate-500 mb-6">
            <button onClick={() => navigate('/home')} className="hover:text-brand-blue transition-colors duration-150">
              Home
            </button>
            {product.category && (
              <>
                <span className="mx-2">/</span>
                <span>{product.category.level1MainCategory}</span>
                <span className="mx-2">&gt;</span>
                <span>{product.category.level2SubCategory}</span>
                <span className="mx-2">&gt;</span>
                <span>{product.category.level3ProductType}</span>
              </>
            )}
            <span className="mx-2">/</span>
            <span className="text-brand-navy font-medium">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Image Section */}
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="aspect-square bg-slate-50 rounded-md flex items-center justify-center">
                <img
                  src={product.images?.[0] || 'https://m.media-amazon.com/images/I/61Qe0euJJZL.jpg'}
                  alt={product.name}
                  className="w-full h-full object-contain rounded p-4"
                />
              </div>
            </div>

            {/* Product Info Section */}
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <h1 className="text-3xl font-bold text-brand-navy mb-2">{product.name}</h1>
              
              <div className="flex items-center gap-4 mb-4 text-sm text-slate-500">
                <span>SKU: {product.sku}</span>
                {product.brand && <span>Brand: {product.brand}</span>}
              </div>

              {/* Stock Status */}
              <div className="mb-6">
                {product.inStock ? (
                  <span className="inline-block bg-success-50 text-success-700 px-3 py-1 rounded text-sm font-medium">
                    In Stock
                  </span>
                ) : (
                  <span className="inline-block bg-error-50 text-error-700 px-3 py-1 rounded text-sm font-medium">
                    Out of Stock
                  </span>
                )}
              </div>

              {/* Pricing */}
              <div className="mb-6 pb-6 border-b border-slate-200">
                <div className="mb-2">
                  <span className="text-4xl font-bold text-brand-navy">
                    ₹{product.customPrice.toLocaleString()}
                  </span>
                </div>
                <div className="text-sm text-slate-500">
                  <span>Per {product.unit}</span>
                  <span className="mx-2">•</span>
                  <span>GST: {product.gstRate}%</span>
                </div>
              </div>

              {/* Quantity Selector */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-brand-navy mb-2">
                  Quantity (Min: {product.minOrderQty} {product.unit})
                </label>
                <div className="flex items-center gap-4">
                  <div className="flex items-center border border-slate-300 rounded-lg">
                    <button
                      onClick={decrementQuantity}
                      className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 transition-colors duration-150 text-slate-700"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(product.minOrderQty, parseInt(e.target.value) || product.minOrderQty))}
                      className="w-20 text-center border-x border-slate-300 py-2 text-brand-navy font-medium"
                      min={product.minOrderQty}
                    />
                    <button
                      onClick={incrementQuantity}
                      className="w-10 h-10 flex items-center justify-center hover:bg-slate-100 transition-colors duration-150 text-slate-700"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-sm text-slate-500">
                    Total: <span className="font-semibold text-brand-navy">₹{(product.customPrice * quantity).toLocaleString()}</span>
                  </span>
                </div>
              </div>

              {/* Add to Cart Button */}
              <button
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className="w-full bg-brand-gold hover:bg-warning-600 text-brand-navy font-semibold h-12 rounded-lg flex items-center justify-center gap-2 transition-colors duration-150 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
              >
                <ShoppingCart className="w-5 h-5" />
                Add to Cart
              </button>

              {/* Description */}
              {product.description && (
                <div className="mt-6 pb-6 border-b border-slate-200">
                  <p className="text-slate-700 leading-relaxed">{product.description}</p>
                </div>
              )}

              {/* Product Details */}
              <div className="mt-6">
                <h2 className="text-xl font-semibold text-brand-navy mb-4">Product Details</h2>
                
                {product.specifications && product.specifications.length > 0 && (
                  <div>
                    <h3 className="font-medium text-brand-navy mb-2">Specifications</h3>
                    <table className="w-full text-sm">
                      <tbody>
                        {product.specifications.map((spec, index) => (
                          <tr key={index} className="border-b border-slate-200">
                            <td className="py-2 text-slate-500">{spec.name}</td>
                            <td className="py-2 text-brand-navy font-medium text-right">
                              {spec.value} {spec.unit || ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-4 space-y-2 text-sm">
                  <p className="text-slate-500">
                    Category: <span className="text-brand-navy font-medium">
                      {product.category.level1MainCategory} &gt; {product.category.level2SubCategory} &gt; {product.category.level3ProductType}
                    </span>
                  </p>
                  <p className="text-slate-500">
                    HSN Code: <span className="text-brand-navy font-medium font-mono">{product.category.hsnCode}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
