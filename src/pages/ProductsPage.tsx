import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import {
  ChevronDown, ChevronRight, Search, ShoppingCart,
  Package, SlidersHorizontal, Grid3X3, List, X, CheckCircle2,
  Tag, ArrowRight, Filter, ClipboardList
} from 'lucide-react';
import Header from '@/components/Header';
import AdHocRequestModal from '@/components/AdHocRequestModal';

export default function ProductsPage() {
  const navigate = useNavigate();
  const { addItem, getTotalItems } = useCartStore();
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLevel1, setSelectedLevel1] = useState<string | undefined>();
  const [selectedLevel2, setSelectedLevel2] = useState<string | undefined>();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc'>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showDialog, setShowDialog] = useState(false);
  const [showOptionsDialog, setShowOptionsDialog] = useState(false);
  const [addedProduct, setAddedProduct] = useState<any>(null);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showAdHocModal, setShowAdHocModal] = useState(false);
  const [adHocSuccess, setAdHocSuccess] = useState(false);

  const canRaiseAdHoc = user?.role === 'branch_admin' || user?.userType === 'branch_admin'
    || user?.role === 'central_admin' || user?.userType === 'central_admin';

  const canSeePrices = user?.userType === 'central_admin' ||
    user?.role === 'super_admin' || user?.role === 'central_admin';

  const categoryTree = useMemo(() => {
    const tree: any = {};
    allCategories.forEach(cat => {
      const l1 = cat.level1MainCategory;
      const l2 = cat.level2SubCategory;
      if (!l1 || !l2) return;
      if (!tree[l1]) tree[l1] = { count: 0, subcategories: {} };
      if (!tree[l1].subcategories[l2]) tree[l1].subcategories[l2] = 0;
    });
    products.forEach(p => {
      if (!p.category) return;
      const l1 = p.category.level1MainCategory;
      const l2 = p.category.level2SubCategory;
      if (tree[l1]) {
        tree[l1].count++;
        if (tree[l1].subcategories[l2] !== undefined) tree[l1].subcategories[l2]++;
      }
    });
    return tree;
  }, [products, allCategories]);

  const filteredProducts = useMemo(() => {
    let list = products;
    if (selectedLevel1) {
      list = list.filter(p => {
        if (!p.category) return false;
        if (selectedLevel2) return p.category.level1MainCategory === selectedLevel1 && p.category.level2SubCategory === selectedLevel2;
        return p.category.level1MainCategory === selectedLevel1;
      });
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(p => p.name?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q));
    }
    if (sortBy === 'name') list = [...list].sort((a, b) => a.name?.localeCompare(b.name));
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => (a.customPrice || 0) - (b.customPrice || 0));
    if (sortBy === 'price_desc') list = [...list].sort((a, b) => (b.customPrice || 0) - (a.customPrice || 0));
    return list;
  }, [products, selectedLevel1, selectedLevel2, searchQuery, sortBy]);

  const handleCategorySelect = (level1?: string, level2?: string) => {
    setSelectedLevel1(level1);
    setSelectedLevel2(level2);
    setShowMobileSidebar(false);
  };

  const toggleCategory = (category: string) => {
    const s = new Set(expandedCategories);
    s.has(category) ? s.delete(category) : s.add(category);
    setExpandedCategories(s);
  };

  const handleAddToCart = (e: React.MouseEvent, product: any) => {
    e.stopPropagation();
    if (!product.inStock) return;
    setAddedProduct({ ...product, quantity: 1 });
    setShowDialog(true);
  };

  const handleConfirmation = () => {
    addItem(addedProduct, 1);
    setShowDialog(false);
    setShowOptionsDialog(true);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/catalog/products', { params: { limit: 1000 } }),
          api.get('/categories', { params: { limit: 1000 } }),
        ]);
        setProducts(productsRes.data.products || []);
        setAllCategories(categoriesRes.data.data?.categories || categoriesRes.data.categories || []);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <Header />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Loading catalog…</p>
          </div>
        </div>
      </div>
    );
  }

  const breadcrumb = !selectedLevel1 ? 'All Products'
    : !selectedLevel2 ? selectedLevel1
    : `${selectedLevel1} › ${selectedLevel2}`;

  // ── SIDEBAR ──────────────────────────────────────────────────────────
  const Sidebar = () => (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[10px] font-semibold text-white/40 uppercase tracking-widest">Categories</h2>
        {(selectedLevel1 || selectedLevel2) && (
          <button onClick={() => handleCategorySelect()} className="text-[11px] text-primary-300 font-semibold hover:text-white transition-colors">
            Clear
          </button>
        )}
      </div>

      <button
        onClick={() => handleCategorySelect()}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium mb-1 transition-all ${
          !selectedLevel1 ? 'gradient-brand text-white shadow-brand' : 'text-white/60 hover:bg-white/8 hover:text-white'
        }`}
      >
        <span>All Products</span>
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          !selectedLevel1 ? 'bg-white/20 text-white' : 'bg-white/10 text-white/50'
        }`}>{products.length}</span>
      </button>

      <div className="space-y-0.5 mt-2">
        {Object.keys(categoryTree).map(level1 => (
          <div key={level1}>
            <button
              onClick={() => { toggleCategory(level1); handleCategorySelect(level1); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all ${
                selectedLevel1 === level1 && !selectedLevel2
                  ? 'bg-white/15 text-white font-semibold'
                  : 'text-white/55 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex-1 text-left truncate">{level1}</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="text-xs text-white/30">{categoryTree[level1].count}</span>
                {expandedCategories.has(level1)
                  ? <ChevronDown className="w-3.5 h-3.5 text-white/30" />
                  : <ChevronRight className="w-3.5 h-3.5 text-white/30" />}
              </div>
            </button>

            {expandedCategories.has(level1) && (
              <div className="ml-3 mt-0.5 space-y-0.5 border-l-2 border-white/10 pl-3">
                {Object.keys(categoryTree[level1].subcategories).map(level2 => (
                  <button
                    key={level2}
                    onClick={() => handleCategorySelect(level1, level2)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                      selectedLevel1 === level1 && selectedLevel2 === level2
                        ? 'bg-white/15 text-white font-semibold'
                        : 'text-white/45 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <span className="flex-1 text-left truncate">{level2}</span>
                    <span className="text-white/25 text-[11px]">{categoryTree[level1].subcategories[level2]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(160deg, hsl(220,45%,97%) 0%, hsl(267,30%,96%) 100%)' }}>
      <Header />

      {/* ── PAGE HEADER ── */}
      <div style={{ background: 'linear-gradient(135deg, hsl(220,45%,10%) 0%, hsl(230,50%,8%) 60%, hsl(267,55%,16%) 100%)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-white/40 mb-1">
                <span className="hover:text-white/70 cursor-pointer transition-colors" onClick={() => handleCategorySelect()}>Catalog</span>
                {selectedLevel1 && <><ChevronRight className="w-3 h-3" /><span className="text-white/60">{selectedLevel1}</span></>}
                {selectedLevel2 && <><ChevronRight className="w-3 h-3" /><span className="text-white/60">{selectedLevel2}</span></>}
              </div>
              <h1 className="text-xl font-bold text-white">
                {breadcrumb}
                <span className="text-sm font-normal text-white/40 ml-2">{filteredProducts.length} items</span>
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {getTotalItems() > 0 && (
                <button
                  onClick={() => navigate('/cart')}
                  className="flex items-center gap-2 bg-white text-primary px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary-50 transition-all shadow-lg"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Requisition ({getTotalItems()})
                </button>
              )}
              {canRaiseAdHoc && (
                <button
                  onClick={() => setShowAdHocModal(true)}
                  className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-lg"
                >
                  <ClipboardList className="w-4 h-4" />
                  Request Unlisted Item
                </button>
              )}
              {/* Bulk Upload removed — dashboard only */}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-6">

          {/* ── DESKTOP SIDEBAR ── */}
          <aside className="hidden lg:block w-56 flex-shrink-0">
            <div className="rounded-2xl border border-white/10 p-4 sticky top-20" style={{ background: 'linear-gradient(160deg, hsl(220,45%,12%) 0%, hsl(267,40%,14%) 100%)' }}>
              <Sidebar />
            </div>
          </aside>

          {/* ── MAIN CONTENT ── */}
          <div className="flex-1 min-w-0">

            {/* Toolbar */}
            <div className="flex items-center gap-3 mb-5 bg-white/70 backdrop-blur-sm border border-white/80 rounded-2xl px-4 py-3 shadow-sm">
              {/* Mobile filter */}
              <button
                onClick={() => setShowMobileSidebar(true)}
                className="lg:hidden flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-700 shadow-sm"
              >
                <Filter className="w-4 h-4" /> Filter
              </button>

              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search products…"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary shadow-sm"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                    <X className="w-3.5 h-3.5 text-slate-400 hover:text-slate-600" />
                  </button>
                )}
              </div>

              {/* Sort */}
              <div className="relative">
                <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as any)}
                  className="pl-8 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-sm appearance-none cursor-pointer"
                >
                  <option value="name">Name A–Z</option>
                  {canSeePrices && <option value="price_asc">Price: Low–High</option>}
                  {canSeePrices && <option value="price_desc">Price: High–Low</option>}
                </select>
              </div>

              {/* View toggle */}
              <div className="hidden sm:flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Empty state */}
            {filteredProducts.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-16 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Package className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="font-bold text-slate-900 mb-1">No products found</h3>
                <p className="text-slate-500 text-sm mb-4">Try adjusting your search or category filter.</p>
                <button onClick={() => { setSearchQuery(''); handleCategorySelect(); }} className="text-sm text-primary font-semibold hover:underline">
                  Clear filters
                </button>
              </div>
            )}

            {/* ── GRID VIEW ── */}
            {viewMode === 'grid' && filteredProducts.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProducts.map(p => (
                  <div
                    key={p._id}
                    onClick={() => navigate(`/product/${p._id}`)}
                    className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:border-primary/40 hover:shadow-xl transition-all duration-200 cursor-pointer flex flex-col"
                  >
                    {/* top accent */}
                    <div className="h-0.5 w-full gradient-brand" />
                    {/* Image */}
                    <div className="relative aspect-square overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(210,30%,96%) 0%, hsl(267,20%,94%) 100%)' }}>
                      {p.images?.[0]?.url ? (
                        <img
                          src={p.images[0].url}
                          alt={p.name}
                          className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400" style={{ background: 'linear-gradient(135deg, hsl(210,30%,96%) 0%, hsl(267,20%,94%) 100%)' }}>
                          <Package className="w-10 h-10 mb-1" />
                          <span className="text-xs">No image</span>
                        </div>
                      )}
                      {/* Stock badge */}
                      <div className="absolute top-2 left-2">
                        {p.inStock
                          ? <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">In Stock</span>
                          : <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">Out of Stock</span>
                        }
                      </div>
                      {/* Hover overlay CTA */}
                      <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                        <button
                          onClick={e => handleAddToCart(e, p)}
                          disabled={!p.inStock}
                          className="flex items-center gap-2 gradient-brand text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-brand hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <ShoppingCart className="w-4 h-4" /> Add to Requisition
                        </button>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-3 flex flex-col flex-1">
                      {p.category?.level2SubCategory && (
                        <div className="flex items-center gap-1 mb-1.5">
                          <Tag className="w-3 h-3 text-slate-400" />
                          <span className="text-[10px] text-slate-400 truncate">{p.category.level2SubCategory}</span>
                        </div>
                      )}
                      <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 flex-1 mb-2">{p.name}</h3>
                      {canSeePrices && p.customPrice ? (
                        <div>
                          {p.mrp && p.mrp > p.customPrice && (
                            <p className="text-xs text-slate-400 line-through">MRP ₹{p.mrp.toLocaleString('en-IN')}</p>
                          )}
                          <p className="text-base font-bold text-slate-900">₹{p.customPrice.toLocaleString('en-IN')}</p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Price on request</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ── LIST VIEW ── */}
            {viewMode === 'list' && filteredProducts.length > 0 && (
              <div className="rounded-2xl border border-white/60 shadow-card overflow-hidden" style={{ background: 'rgba(255,255,255,0.85)' }}>
                <div className="divide-y divide-slate-50">
                  {filteredProducts.map(p => (
                    <div
                      key={p._id}
                      onClick={() => navigate(`/product/${p._id}`)}
                      className="group flex items-center gap-4 px-5 py-3.5 hover:bg-primary-50/40 cursor-pointer transition-colors"
                    >
                      {/* Thumbnail */}
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {p.images?.[0]?.url
                          ? <img src={p.images[0].url} alt={p.name} className="w-full h-full object-contain p-1" />
                          : <Package className="w-5 h-5 text-slate-400" />}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">{p.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">
                          {p.category?.level1MainCategory}{p.category?.level2SubCategory ? ` › ${p.category.level2SubCategory}` : ''}
                        </p>
                      </div>
                      {/* Price */}
                      <div className="text-right flex-shrink-0 w-28">
                        {canSeePrices && p.customPrice
                          ? <div>
                              {p.mrp && p.mrp > p.customPrice && (
                                <p className="text-[10px] text-slate-400 line-through">MRP ₹{p.mrp.toLocaleString('en-IN')}</p>
                              )}
                              <p className="text-sm font-bold text-slate-900">₹{p.customPrice.toLocaleString('en-IN')}</p>
                            </div>
                          : <p className="text-xs text-slate-400 italic">On request</p>}
                        {p.inStock
                          ? <span className="text-[10px] text-emerald-600 font-semibold">● In Stock</span>
                          : <span className="text-[10px] text-red-500 font-semibold">● Out of Stock</span>}
                      </div>
                      {/* CTA */}
                      <button
                        onClick={e => handleAddToCart(e, p)}
                        disabled={!p.inStock}
                        className="flex-shrink-0 flex items-center gap-1.5 gradient-brand text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow-brand hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" /> Add
                      </button>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 flex-shrink-0 transition-colors" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── AD-HOC SUCCESS TOAST ── */}
      {adHocSuccess && (
        <div className="fixed top-4 right-4 z-[100] flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-semibold bg-emerald-600 text-white">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          Ad-hoc request submitted successfully!
        </div>
      )}

      {/* ── AD-HOC REQUEST MODAL ── */}
      {showAdHocModal && (
        <AdHocRequestModal
          onClose={() => setShowAdHocModal(false)}
          onSuccess={() => {
            setShowAdHocModal(false);
            setAdHocSuccess(true);
            setTimeout(() => setAdHocSuccess(false), 3500);
          }}
        />
      )}

      {/* ── MOBILE SIDEBAR DRAWER ── */}
      {showMobileSidebar && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowMobileSidebar(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-2xl p-5 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-slate-900">Filter by Category</h2>
              <button onClick={() => setShowMobileSidebar(false)}>
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <Sidebar />
          </div>
        </div>
      )}

      {/* ── ADD TO CART CONFIRM MODAL ── */}
      {showDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 gradient-brand rounded-2xl flex items-center justify-center mb-4 shadow-brand">
                <ShoppingCart className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Add to Requisition?</h3>
              <p className="text-slate-500 text-sm mb-6">
                <span className="font-semibold text-slate-700">{addedProduct?.name}</span> will be added to your current requisition.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => { setShowDialog(false); setAddedProduct(null); }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmation}
                  className="flex-1 gradient-brand text-white py-2.5 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all"
                >
                  Add Item
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── POST-ADD OPTIONS MODAL ── */}
      {showOptionsDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-6">
              <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Added to Requisition</h3>
              <p className="text-slate-500 text-sm mb-6">
                <span className="font-semibold text-slate-700">{addedProduct?.name}</span> has been added. What would you like to do next?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowOptionsDialog(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                >
                  Keep Browsing
                </button>
                <button
                  onClick={() => { setShowOptionsDialog(false); navigate('/cart'); }}
                  className="flex-1 gradient-brand text-white py-2.5 rounded-xl font-semibold text-sm shadow-brand hover:opacity-90 transition-all flex items-center justify-center gap-2"
                >
                  View Requisition <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
