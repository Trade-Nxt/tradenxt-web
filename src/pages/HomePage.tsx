import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, BarChart3, ChevronRight } from 'lucide-react';
import Header from '@/components/Header';
import ActionCard from '@/components/ui/ActionCard';
import OrderCard from '@/components/ui/OrderCard';
import KPICard from '@/components/ui/KPICard';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isBranchUser } = useAuthStore();
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersRes = await orderService.getOrders();
        setRecentOrders((ordersRes.orders || []).slice(0, 5));

        if (isBranchUser()) {
          const budgetRes = await budgetService.getBranchBudget();
          setBudgetData(budgetRes.budget);
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isBranchUser]);

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  const budgetUsedPercent = budgetData 
    ? ((budgetData.allocated - budgetData.available) / budgetData.allocated * 100).toFixed(0)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Welcome Section */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-gray-600">Here's your procurement dashboard overview.</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <ActionCard
            icon={ShoppingCart}
            title="Browse Catalog"
            description="Explore items"
            onClick={() => navigate('/products')}
            iconBgColor="bg-blue-100"
            iconColor="text-blue-600"
          />
          <ActionCard
            icon={Package}
            title="My Requisitions"
            description="Track requisitions"
            onClick={() => navigate('/orders')}
            iconBgColor="bg-green-100"
            iconColor="text-green-600"
          />
          {isBranchUser() && (
            <ActionCard
              icon={Wallet}
              title="Budget Status"
              description="View your budget"
              onClick={() => navigate('/branch-budget')}
              iconBgColor="bg-orange-100"
              iconColor="text-orange-600"
            />
          )}
          <ActionCard
            icon={BarChart3}
            title="Reports"
            description="View analytics"
            onClick={() => navigate('/budget-overview')}
            iconBgColor="bg-purple-100"
            iconColor="text-purple-600"
          />
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Orders - 2 columns */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Recent Requisitions</h2>
                <button
                  onClick={() => navigate('/orders')}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                >
                  View All
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              
              {recentOrders.length === 0 ? (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No requisitions yet</p>
                  <button
                    onClick={() => navigate('/products')}
                    className="mt-3 text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    Start Browsing
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentOrders.map((order) => (
                    <OrderCard
                      key={order._id}
                      orderNumber={order.orderNumber}
                      itemsDescription={`${order.items?.length || 0} items`}
                      amount={order.totals?.grandTotal || order.totalAmount || 0}
                      status={order.status}
                      date={new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                      onClick={() => navigate(`/orders/${order._id}`)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Tools - 1 column */}
          <div className="space-y-6">
            {/* Budget Card */}
            {isBranchUser() && budgetData && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Budget Overview</h3>
                <div className="space-y-3">
                  <KPICard
                    label="Allocated"
                    value={`₹${budgetData.allocated?.toLocaleString('en-IN')}`}
                  />
                  <KPICard
                    label="Available"
                    value={`₹${budgetData.available?.toLocaleString('en-IN')}`}
                  />
                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Used</span>
                      <span className="text-sm font-semibold text-gray-900">{budgetUsedPercent}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          Number(budgetUsedPercent) >= 90
                            ? 'bg-red-600'
                            : Number(budgetUsedPercent) >= 75
                            ? 'bg-orange-500'
                            : 'bg-green-600'
                        }`}
                        style={{ width: `${budgetUsedPercent}%` }}
                      />
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/branch-budget')}
                    className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium text-sm transition-colors"
                  >
                    View Details
                  </button>
                </div>
              </div>
            )}

            {/* Quick Links */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Links</h3>
              <div className="space-y-2">
                <button
                  onClick={() => navigate('/products')}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Browse Catalog
                </button>
                <button
                  onClick={() => navigate('/cart')}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  View Cart
                </button>
                <button
                  onClick={() => navigate('/orders')}
                  className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
                >
                  Requisition History
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
