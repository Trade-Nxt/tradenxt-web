import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '@/services/api';
import { ChevronDown, ChevronRight, Upload } from 'lucide-react';
import Header from '@/components/Header';

export default function ProductsPage() {
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { user } = useAuthStore();
  const [products, setProducts] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLevel1, setSelectedLevel1] = useState<string | undefined>();
  const [selectedLevel2, setSelectedLevel2] = useState<string | undefined>();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [showDialog, setShowDialog] = useState(false);
  const [showOptionsDialog, setShowOptionsDialog] = useState(false);
  const [addedProduct, setAddedProduct] = useState<any>(null);

  // Check if user can see prices (Central Admin or Super Admin)
  const canSeePrices = user?.userType === 'central_admin' || 
                       user?.role === 'super_admin' ||
                       user?.role === 'central_admin';

  const filteredProducts = useMemo(() => {
    if (!selectedLevel1 && !selectedLevel2) return products;
    return products.filter(p => {
      if (!p.category) return false;
      if (selectedLevel2) {
        return p.category.level1MainCategory === selectedLevel1 && 
               p.category.level2SubCategory === selectedLevel2;
      }
      return p.category.level1MainCategory === selectedLevel1;
    });
  }, [products, selectedLevel1, selectedLevel2]);

  const categoryTree = useMemo(() => {
    const tree: any = {};

    // Build tree from all categories
    allCategories.forEach(cat => {
      const l1 = cat.level1MainCategory;
      const l2 = cat.level2SubCategory;
      if (!l1 || !l2) return;
      if (!tree[l1]) tree[l1] = { count: 0, subcategories: {} };
      if (!tree[l1].subcategories[l2]) tree[l1].subcategories[l2] = 0;
    });

    // Add product counts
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

  const handleCategorySelect = (level1?: string, level2?: string) => {
    setSelectedLevel1(level1);
    setSelectedLevel2(level2);
  };

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(category)) {
      newExpanded.delete(category);
    } else {
      newExpanded.add(category);
    }
    setExpandedCategories(newExpanded);
  };

  const handleAddToCart = (e: React.MouseEvent, product: any) => {
    e.stopPropagation();
    setAddedProduct({...product, quantity: 1});
    setShowDialog(true);
  };

  const handleConfirmation = () => {
    addItem(addedProduct, 1);
    setShowDialog(false);
    setShowOptionsDialog(true);
  };

  const handleCancel = () => {
    setShowDialog(false);
    setAddedProduct(null);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [productsRes, categoriesRes] = await Promise.all([
          api.get('/catalog/products', { params: { limit: 1000 } }),
          api.get('/categories', { params: { limit: 1000 } })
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
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading catalog...</p>
          </div>
        </div>
      </div>
    );
  }

  const getCategoryBreadcrumb = () => {
    if (!selectedLevel1) return 'All Items';
    if (!selectedLevel2) return selectedLevel1;
    return `${selectedLevel1} > ${selectedLevel2}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Category Sidebar */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white border border-gray-200 rounded-lg p-4 sticky top-20">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Categories</h2>
              
              <button
                onClick={() => handleCategorySelect()}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium mb-2 ${
                  !selectedLevel1 ? 'bg-blue-100 text-blue-700' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                All Items ({products.length})
              </button>

              <div className="space-y-1">
                {Object.keys(categoryTree).map(level1 => (
                  <div key={level1}>
                    <button
                      onClick={() => {
                        toggleCategory(level1);
                        handleCategorySelect(level1);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                        selectedLevel1 === level1 && !selectedLevel2
                          ? 'bg-blue-100 text-blue-700 font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <span className="flex-1 text-left">{level1}</span>
                      <span className="text-xs text-gray-500 mr-2">({categoryTree[level1].count})</span>
                      {expandedCategories.has(level1) ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </button>
                    
                    {expandedCategories.has(level1) && (
                      <div className="ml-4 mt-1 space-y-1">
                        {Object.keys(categoryTree[level1].subcategories).map(level2 => (
                          <button
                            key={level2}
                            onClick={() => handleCategorySelect(level1, level2)}
                            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm ${
                              selectedLevel1 === level1 && selectedLevel2 === level2
                                ? 'bg-blue-50 text-blue-700 font-medium'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            <span className="flex-1 text-left">{level2}</span>
                            <span className="text-xs text-gray-500">({categoryTree[level1].subcategories[level2]})</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Products Grid */}
          <div className="flex-1">
            <div className="mb-6 flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">
                {getCategoryBreadcrumb()}
                <span className="text-gray-500 text-base font-normal ml-2">({filteredProducts.length})</span>
              </h1>
              {canSeePrices && (
                <button
                  onClick={() => navigate('/bulk-upload')}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <Upload className="w-4 h-4" /> Upload Excel
                </button>
              )}
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map(p => (
                <div 
                  key={p._id} 
                  className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:border-blue-500 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                  onClick={() => navigate(`/product/${p._id}`)}
                >
                  <div className="aspect-square bg-gray-50 flex items-center justify-center p-3">
                    {p.images?.[0]?.url ? (
                      <img 
                        src={p.images[0].url} 
                        alt={p.images[0].alt || p.name} 
                        className="w-full h-full object-contain" 
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <svg className="w-12 h-12 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-xs">No Image</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="p-3">
                    <h3 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2 min-h-[40px]">
                      {p.name}
                    </h3>
                    
                    {canSeePrices && p.customPrice && (
                      <div className="mb-2">
                        <span className="text-xl font-bold text-gray-900">₹{p.customPrice?.toLocaleString()}</span>
                      </div>
                    )}
                    
                    <div className="mb-3">
                      {p.inStock ? (
                        <span className="inline-block text-xs font-medium text-green-700 bg-green-100 px-2 py-1 rounded">Available</span>
                      ) : (
                        <span className="inline-block text-xs font-medium text-red-700 bg-red-100 px-2 py-1 rounded">Out of Stock</span>
                      )}
                    </div>
                    
                    <button 
                      onClick={(e) => handleAddToCart(e, p)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-10 rounded-lg transition-colors duration-150 text-sm disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed" 
                      disabled={!p.inStock}
                    >
                      Add to Requisition
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
      
      {showDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm mx-4">
            <h3 className="text-lg font-semibold mb-2">Add to Requisition?</h3>
            <p className="text-gray-600 mb-4">
              Do you want to add {addedProduct?.name} to your requisition?
            </p>
            <div className="flex gap-2">
              <button 
                onClick={handleCancel}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded-lg"
              >
                No
              </button>
              <button 
                onClick={handleConfirmation}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded-lg"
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
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 px-4 rounded-lg"
              >
                Continue Browsing
              </button>
              <button 
                onClick={() => { setShowOptionsDialog(false); navigate('/cart'); }}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg"
              >
                View Requisition
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
