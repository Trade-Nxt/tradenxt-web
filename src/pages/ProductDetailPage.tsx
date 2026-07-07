import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import api from '@/services/api';
import { Plus, Minus, ShoppingCart, ChevronRight, ChevronLeft, Package } from 'lucide-react';
import { useNotification } from '@/hooks/useNotification';

interface Product {
  _id: string;
  name: string;
  sku: string;
  description: string;
  brand: string;
  mrp?: number;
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
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const canSeePrices = user?.userType === 'central_admin' ||
    user?.role === 'super_admin' || user?.role === 'central_admin';

  useEffect(() => { fetchProduct(); setSelectedImageIndex(0); }, [id]);

  const fetchProduct = async () => {
    try {
      // Fetch single product by ID
      const productRes = await api.get(`/catalog/products/${id}`);
      const found: Product = productRes.data.product;
      if (found) { setProduct(found); setQuantity(found.minOrderQty || 1); }

      // Fetch catalog in background for related products
      api.get('/catalog/products', { params: { limit: 200 } })
        .then(res => setAllProducts(res.data.products || [])).catch(() => {});
    } catch (err: any) {
      console.error('Failed to load product:', err?.response?.status, err?.response?.data || err.message);
      // Fallback: try fetching from catalog list
      try {
        const res = await api.get('/catalog/products', { params: { limit: 1000 } });
        const products: Product[] = res.data.products || [];
        setAllProducts(products);
        const found = products.find(p => p._id === id);
        if (found) { setProduct(found); setQuantity(found.minOrderQty || 1); }
      } catch {} 
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-500 text-sm">Loading product…</p>
          </div>
        </div>
    );
  }

  if (!product) {
    return (
      <div className="flex items-center justify-center py-32 text-center">
          <div>
            <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 font-semibold mb-4">Product not found</p>
            <button onClick={() => navigate('/products')} className="gradient-brand text-white px-5 py-2 rounded-lg text-sm font-semibold">
              Back to Catalog
            </button>
          </div>
        </div>
    );
  }

  const discountPct = product.mrp && product.mrp > product.customPrice
    ? Math.round((1 - product.customPrice / product.mrp) * 100) : 0;

  const brandProducts = product.brand
    ? allProducts.filter(p => p.brand === product.brand && p._id !== product._id).slice(0, 6)
    : [];

  const exploreProducts = allProducts
    .filter(p => p._id !== product._id && (!product.brand || p.brand !== product.brand))
    .slice(0, 12);

  return (
    <div style={{ zoom: 0.9 }}>
      {NotificationBanner}
      {/* Breadcrumb */}
      <div className="border-b border-slate-100 bg-white">
        <div className="px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
            <button onClick={() => navigate('/home')} className="hover:text-primary hover:underline">Home</button>
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <button onClick={() => navigate('/products')} className="hover:text-primary hover:underline">Catalog</button>
            {product.category && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-300" />
                <button
                  onClick={() => navigate('/products', { state: { level1: product.category.level1MainCategory } })}
                  className="hover:text-primary hover:underline"
                >
                  {product.category.level1MainCategory}
                </button>
                <ChevronRight className="w-3 h-3 text-slate-300" />
                <button
                  onClick={() => navigate('/products', { state: { level1: product.category.level1MainCategory, level2: product.category.level2SubCategory } })}
                  className="hover:text-primary hover:underline"
                >
                  {product.category.level2SubCategory}
                </button>
              </>
            )}
            <ChevronRight className="w-3 h-3 text-slate-300" />
            <span className="text-slate-800 font-medium">{product.name}</span>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-6">

        {/* ── 3-column layout ── */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* COL 1 – Image Gallery (sticky) */}
          <div className="w-full lg:w-[480px] flex-shrink-0 lg:sticky self-start" style={{ top: '96px' }}>
            {/* Main image */}
            <div
              className="relative flex items-center justify-center rounded-2xl border border-slate-100 shadow-md overflow-hidden mb-3"
              style={{ height: 440, background: 'linear-gradient(135deg, hsl(210,30%,97%) 0%, hsl(267,20%,96%) 100%)' }}
            >
              {product.images?.length > 0 ? (
                <>
                  <img
                    src={product.images[selectedImageIndex]?.url}
                    alt={product.images[selectedImageIndex]?.alt || product.name}
                    className="max-h-full max-w-full object-contain p-4"
                  />
                  {product.images.length > 1 && (
                    <>
                      <button
                        onClick={() => setSelectedImageIndex(i => (i - 1 + product.images.length) % product.images.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white border border-slate-200 rounded-full p-1.5 shadow"
                      >
                        <ChevronLeft className="w-4 h-4 text-slate-600" />
                      </button>
                      <button
                        onClick={() => setSelectedImageIndex(i => (i + 1) % product.images.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white border border-slate-200 rounded-full p-1.5 shadow"
                      >
                        <ChevronRight className="w-4 h-4 text-slate-600" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center text-slate-300 gap-2">
                  <Package className="w-20 h-20" />
                  <span className="text-sm text-slate-400">No image</span>
                </div>
              )}
            </div>
            {/* Thumbnails */}
            {product.images?.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedImageIndex(i)}
                    className={`w-14 h-14 flex-shrink-0 rounded-lg border-2 overflow-hidden transition-all ${
                      i === selectedImageIndex ? 'border-primary ring-2 ring-primary/20 shadow-md' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={img.url} alt={img.alt || product.name} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* COL 2 – Product Info */}
          <div className="flex-1 min-w-0">
            {/* Brand */}
            {product.brand && (
              <button
                onClick={() => navigate('/products', { state: { brand: product.brand } })}
                className="text-sm text-primary hover:underline cursor-pointer mb-1 font-medium text-left"
              >
                Visit the {product.brand} Store
              </button>
            )}

            {/* Name */}
            <h1 className="text-2xl font-semibold text-slate-900 leading-snug mb-3">{product.name}{product.description ? `, ${product.description}` : ''}</h1>

            {/* Category pills + SKU */}
            <div className="flex items-center gap-2 flex-wrap mb-4">
              {product.category?.level2SubCategory && (
                <span className="text-[11px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{product.category.level2SubCategory}</span>
              )}
              {product.category?.level3ProductType && (
                <span className="text-[11px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{product.category.level3ProductType}</span>
              )}
              <span className="text-[11px] text-slate-400 font-mono">SKU: {product.sku}</span>
            </div>

            <div className="border-t border-slate-100 my-4" />

            {/* Price block */}
            {canSeePrices ? (
              <div className="mb-4">
                {discountPct > 0 && (
                  <div className="inline-flex items-center gap-2 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded mb-3">
                    Limited time deal
                  </div>
                )}
                <div className="flex items-baseline gap-3 mb-1">
                  {discountPct > 0 && (
                    <span className="text-2xl font-bold text-red-600">-{discountPct}%</span>
                  )}
                  <span className="text-3xl font-bold text-slate-900">
                    <span className="text-lg align-super font-semibold">₹</span>
                    {Math.floor(product.customPrice).toLocaleString('en-IN')}
                    <span className="text-base font-semibold">.{String(Math.round((product.customPrice % 1) * 100)).padStart(2, '0')}</span>
                  </span>
                </div>
                {discountPct > 0 && (
                  <p className="text-sm text-slate-500 mb-1">
                    M.R.P: <span className="line-through">₹{product.mrp!.toLocaleString('en-IN')}</span>
                  </p>
                )}
                <p className="text-xs text-slate-500">Inclusive of all taxes · {product.gstRate}% GST</p>
              </div>
            ) : (
              <p className="text-slate-400 italic text-sm mb-4">Price on request</p>
            )}

            <div className="border-t border-slate-100 my-4" />

            {/* Product details table */}
            <div className="mb-6">
              <h2 className="text-base font-semibold text-slate-900 mb-3">Product Details</h2>
              <table className="text-sm w-full">
                <tbody>
                  {[
                    ['Brand', product.brand],
                    ['Description', product.description],
                    ['Category', product.category ? `${product.category.level1MainCategory} › ${product.category.level2SubCategory} › ${product.category.level3ProductType}` : ''],
                    ['Sub-Category', product.category?.level2SubCategory],
                    ['Product Type', product.category?.level3ProductType],
                    ['SKU', product.sku],
                    ['Unit', product.unit],
                    ['Min. Order Qty', `${product.minOrderQty} ${product.unit}`],
                    ['HSN Code', product.category?.hsnCode || product.hsnCode],
                    ['GST Rate', `${product.gstRate}%`],
                    ['Stock Status', product.inStock ? 'In Stock' : 'Out of Stock'],
                  ].filter(([, v]) => v).map(([label, value]) => (
                    <tr key={label} className="border-b border-slate-50">
                      <td className="py-2 pr-4 text-slate-500 whitespace-nowrap w-36">{label}</td>
                      <td className="py-2 text-slate-800 font-medium">{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Specifications */}
            {product.specifications && product.specifications.length > 0 && (
              <div>
                <h2 className="text-base font-semibold text-slate-900 mb-3">Specifications</h2>
                <table className="text-sm w-full">
                  <tbody>
                    {product.specifications.map((spec, i) => (
                      <tr key={i} className="border-b border-slate-50">
                        <td className="py-2 pr-4 text-slate-500 whitespace-nowrap w-36">{spec.name}</td>
                        <td className="py-2 text-slate-800 font-medium">{spec.value}{spec.unit ? ` ${spec.unit}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* COL 3 – Buy Box (sticky) */}
          <div className="w-full lg:w-[320px] flex-shrink-0 lg:sticky self-start" style={{ top: '96px' }}>
            <div className="border border-slate-100 rounded-2xl p-7 shadow-md bg-white">
              {/* Price */}
              {canSeePrices ? (
                <div className="mb-3">
                  <div className="flex items-baseline gap-1 mb-0.5">
                    <span className="text-sm align-super text-slate-900 font-semibold">₹</span>
                    <span className="text-4xl font-extrabold text-slate-900">{product.customPrice.toLocaleString('en-IN')}</span>
                  </div>
                  {discountPct > 0 && (
                    <p className="text-sm text-slate-400">M.R.P: <span className="line-through">₹{product.mrp!.toLocaleString('en-IN')}</span>
                      <span className="text-red-600 font-bold ml-1">({discountPct}% off)</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic mb-3">Price on request</p>
              )}

              {/* Stock */}
              <p className={`text-base font-bold mb-4 ${product.inStock ? 'text-emerald-600' : 'text-red-500'}`}>
                {product.inStock ? 'In stock' : 'Out of stock'}
              </p>

              {/* Quantity */}
              <div className="mb-3">
                <p className="text-sm text-slate-600 mb-2 font-medium">Quantity: (min. {product.minOrderQty})</p>
                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden w-fit">
                  <button
                    onClick={() => setQuantity(q => Math.max(product.minOrderQty, q - 1))}
                    className="w-11 h-11 flex items-center justify-center hover:bg-slate-50 text-slate-600"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(Math.max(product.minOrderQty, parseInt(e.target.value) || product.minOrderQty))}
                    className="w-14 text-center text-base font-bold border-x border-slate-200 py-2.5 focus:outline-none"
                    min={product.minOrderQty}
                  />
                  <button
                    onClick={() => setQuantity(q => q + 1)}
                    className="w-11 h-11 flex items-center justify-center hover:bg-slate-50 text-slate-600"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Total */}
              {canSeePrices && (
                <p className="text-sm text-slate-600 mb-4 font-medium">
                  Total: <span className="font-extrabold text-slate-900 text-lg">₹{(product.customPrice * quantity).toLocaleString('en-IN')}</span>
                </p>
              )}

              {/* Add to Requisition */}
              <button
                onClick={() => { addItem(product, quantity); notify.success(`${product.name} added to requisition!`); }}
                disabled={!product.inStock}
                className="w-full bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed text-base mb-3"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Requisition
              </button>

              <div className="border-t border-slate-100 mt-4 pt-4 space-y-2 text-sm text-slate-500">
                <div className="flex gap-2"><span className="text-slate-400 w-20">Unit</span><span className="text-slate-700 font-medium">{product.unit}</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-20">HSN Code</span><span className="text-slate-700 font-mono">{product.category?.hsnCode}</span></div>
                <div className="flex gap-2"><span className="text-slate-400 w-20">GST</span><span className="text-slate-700 font-medium">{product.gstRate}%</span></div>
              </div>
            </div>
          </div>
        </div>

        {/* ── More from Brand ── */}
        {brandProducts.length > 0 && (
          <div className="mt-12 border-t border-slate-100 pt-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">More from {product.brand}</h2>
              <button onClick={() => navigate('/products')} className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                View all <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
              {brandProducts.map(p => {
                const pd = p.mrp && p.mrp > p.customPrice ? Math.round((1 - p.customPrice / p.mrp) * 100) : 0;
                return (
                  <div
                    key={p._id}
                    onClick={() => { navigate(`/product/${p._id}`); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:border-primary/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
                  >
                    <div
                      className="aspect-square overflow-hidden flex items-center justify-center p-3"
                      style={{ background: 'linear-gradient(135deg, hsl(210,30%,97%) 0%, hsl(267,20%,95%) 100%)' }}
                    >
                      {p.images?.[0]?.url
                        ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300" />
                        : <Package className="w-10 h-10 text-slate-300" />
                      }
                    </div>
                    <div className="p-3 flex-1 flex flex-col">
                      {canSeePrices && p.customPrice ? (
                        <>
                          {pd > 0 && <span className="text-[10px] font-bold text-red-600 mb-0.5">{pd}% off</span>}
                          <p className="text-sm font-bold text-slate-900">₹{p.customPrice.toLocaleString('en-IN')}</p>
                          {pd > 0 && <p className="text-[10px] text-slate-400 line-through">₹{p.mrp!.toLocaleString('en-IN')}</p>}
                        </>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Price on request</p>
                      )}
                      <p className="text-xs font-semibold text-slate-800 mt-1 leading-snug">{p.name}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── More items to explore ── */}
        {exploreProducts.length > 0 && (
          <div className="mt-12 border-t border-slate-100 pt-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900">More items to explore</h2>
              <button onClick={() => navigate('/products')} className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
                View full catalog <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {exploreProducts.map(p => {
                const pd = p.mrp && p.mrp > p.customPrice ? Math.round((1 - p.customPrice / p.mrp) * 100) : 0;
                return (
                  <div
                    key={p._id}
                    onClick={() => { navigate(`/product/${p._id}`); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-primary/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex flex-col"
                  >
                    <div className="h-0.5 w-full gradient-brand" />
                    <div
                      className="relative aspect-square overflow-hidden"
                      style={{ background: 'linear-gradient(135deg, hsl(210,30%,96%) 0%, hsl(267,20%,94%) 100%)' }}
                    >
                      {p.images?.[0]?.url ? (
                        <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Package className="w-10 h-10" />
                        </div>
                      )}
                      {p.inStock
                        ? <span className="absolute top-2 left-2 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">In Stock</span>
                        : <span className="absolute top-2 left-2 text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full">Out of Stock</span>
                      }
                      <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                        <button
                          onClick={e => { e.stopPropagation(); addItem(p, p.minOrderQty); notify.success(`${p.name} added!`); }}
                          disabled={!p.inStock}
                          className="flex items-center gap-2 gradient-brand text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ShoppingCart className="w-4 h-4" /> Add
                        </button>
                      </div>
                    </div>
                    <div className="p-3 flex flex-col flex-1">
                      {canSeePrices && p.customPrice ? (
                        <div className="mb-2">
                          {pd > 0 && (
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">{pd}% off</span>
                              <span className="text-[10px] text-amber-600 font-medium">Limited time deal</span>
                            </div>
                          )}
                          <p className="text-base font-bold text-slate-900">₹{p.customPrice.toLocaleString('en-IN')}</p>
                          {pd > 0 && <p className="text-[11px] text-slate-400">M.R.P: <span className="line-through">₹{p.mrp!.toLocaleString('en-IN')}</span></p>}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic mb-2">Price on request</p>
                      )}
                      <div className="mb-2">
                        {p.brand && <p className="text-[11px] font-bold text-slate-500">{p.brand}</p>}
                        <p className="text-xs font-bold text-slate-900">{p.name}{p.unit && p.minOrderQty ? <span className="font-normal text-slate-500"> · {p.minOrderQty} {p.unit}</span> : null}</p>
                        {p.description && <p className="text-[11px] text-slate-500 mt-0.5">{p.description}</p>}
                        {p.category?.level2SubCategory && (
                          <span className="inline-block mt-1.5 text-[10px] text-primary bg-primary/8 border border-primary/20 px-1.5 py-0.5 rounded-full">
                            {p.category.level2SubCategory}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={e => { e.stopPropagation(); navigate(`/product/${p._id}`); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className="text-[11px] text-primary font-medium hover:underline text-left w-fit"
                      >
                        See other deals →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
