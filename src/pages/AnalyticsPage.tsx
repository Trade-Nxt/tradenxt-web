import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, TrendingUp, TrendingDown, Users, Package, DollarSign, Calendar, ArrowUpRight, ArrowDownRight, Activity, Target, Award, Clock, Download, Filter } from 'lucide-react';
import Header from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { user, isMainAdmin, isBranchUser } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [analyticsData, setAnalyticsData] = useState({
    totalOrders: 0,
    totalSpent: 0,
    avgOrderValue: 0,
    completionRate: 0,
    monthlyGrowth: 0,
    topCategories: [],
    recentActivity: []
  });

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedYear]);

  const handleExport = () => {
    const exportData = {
      year: selectedYear,
      summary: {
        totalOrders: analyticsData.totalOrders,
        totalSpent: analyticsData.totalSpent,
        avgOrderValue: analyticsData.avgOrderValue,
        completionRate: analyticsData.completionRate,
        monthlyGrowth: analyticsData.monthlyGrowth
      },
      topCategories: analyticsData.topCategories,
      recentActivity: analyticsData.recentActivity
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analytics-report-${selectedYear}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getAvailableYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let year = 2020; year <= 2030; year++) {
      years.push(year);
    }
    return years.sort((a, b) => b - a); // Sort descending (newest first)
  };
  const fetchAnalyticsData = async () => {
    try {
      const ordersRes = await orderService.getOrders();
      const orders = ordersRes.orders || [];
      
      // Filter orders by selected year
      const filteredOrders = orders.filter(order => {
        const orderYear = new Date(order.createdAt).getFullYear();
        return orderYear === selectedYear;
      });
      
      // Calculate analytics for filtered data
      const totalOrders = filteredOrders.length;
      const totalSpent = filteredOrders.reduce((sum, order) => sum + (order.totals?.grandTotal || order.totalAmount || 0), 0);
      const avgOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;
      const completedOrders = filteredOrders.filter(order => order.status === 'delivered' || order.status === 'completed').length;
      const completionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;
      
      // Mock monthly growth (in real app, this would come from historical data)
      const monthlyGrowth = Math.floor(Math.random() * 20) + 5;
      
      // Top categories (mock data)
      const topCategories = [
        { name: 'Office Supplies', value: 35, color: 'bg-blue-500' },
        { name: 'Electronics', value: 28, color: 'bg-green-500' },
        { name: 'Furniture', value: 20, color: 'bg-orange-500' },
        { name: 'Stationery', value: 17, color: 'bg-purple-500' }
      ];

      setAnalyticsData({
        totalOrders,
        totalSpent,
        avgOrderValue,
        completionRate,
        monthlyGrowth,
        topCategories,
        recentActivity: filteredOrders.slice(0, 5)
      });
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <p className="text-slate-600 font-medium text-lg">Loading analytics...</p>
            <p className="text-slate-500 text-sm mt-2">Preparing your insights</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />
      
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <nav className="flex items-center space-x-2 text-sm text-slate-500 mb-2">
                <button onClick={() => navigate('/home')} className="hover:text-slate-700">Dashboard</button>
                <span>/</span>
                <span className="text-slate-900 font-medium">Analytics</span>
              </nav>
              <h1 className="text-3xl font-bold text-slate-900">Analytics & Insights</h1>
              <p className="text-slate-600 mt-2">Comprehensive view of your procurement performance</p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-right sm:text-left">
                <p className="text-sm text-slate-500">Last Updated</p>
                <p className="font-semibold text-slate-900">{new Date().toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-white rounded-lg border border-slate-200 px-3 py-2 shadow-sm">
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    className="text-sm font-medium text-slate-700 bg-transparent border-none outline-none cursor-pointer"
                  >
                    {getAvailableYears().map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-medium text-sm transition-colors shadow-lg hover:shadow-xl"
                >
                  <Download className="w-4 h-4" />
                  Export {selectedYear}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div className="flex items-center gap-1 text-green-600">
                <ArrowUpRight className="w-4 h-4" />
                <span className="text-sm font-medium">+{analyticsData.monthlyGrowth}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">{analyticsData.totalOrders}</h3>
            <p className="text-slate-600 text-sm">Total Orders</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-white" />
              </div>
              <div className="flex items-center gap-1 text-green-600">
                <ArrowUpRight className="w-4 h-4" />
                <span className="text-sm font-medium">+12%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">₹{analyticsData.totalSpent.toLocaleString()}</h3>
            <p className="text-slate-600 text-sm">Total Spent</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <div className="flex items-center gap-1 text-green-600">
                <ArrowUpRight className="w-4 h-4" />
                <span className="text-sm font-medium">+8%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">₹{analyticsData.avgOrderValue.toLocaleString()}</h3>
            <p className="text-slate-600 text-sm">Avg Order Value</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-white" />
              </div>
              <div className="flex items-center gap-1 text-green-600">
                <ArrowUpRight className="w-4 h-4" />
                <span className="text-sm font-medium">+5%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900">{analyticsData.completionRate.toFixed(1)}%</h3>
            <p className="text-slate-600 text-sm">Completion Rate</p>
          </div>
        </div>

        {/* Charts and Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Top Categories */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Top Categories</h3>
                <p className="text-sm text-slate-600">Most ordered product categories</p>
              </div>
            </div>
            
            <div className="space-y-4">
              {analyticsData.topCategories.map((category, index) => (
                <div key={category.name} className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-700">{category.name}</span>
                      <span className="text-sm font-bold text-slate-900">{category.value}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${category.color} transition-all duration-500`}
                        style={{ width: `${category.value}%`, animationDelay: `${index * 200}ms` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Performance Metrics */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-shadow duration-300">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Performance Metrics</h3>
                <p className="text-sm text-slate-600">Key performance indicators</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-medium text-slate-600">Avg Processing Time</span>
                </div>
                <p className="text-xl font-bold text-slate-900">2.3 days</p>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <ArrowDownRight className="w-3 h-3" />
                  15% faster
                </p>
              </div>
              
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Award className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-medium text-slate-600">Success Rate</span>
                </div>
                <p className="text-xl font-bold text-slate-900">98.5%</p>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" />
                  2% improvement
                </p>
              </div>
              
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Users className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-medium text-slate-600">Active Users</span>
                </div>
                <p className="text-xl font-bold text-slate-900">24</p>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" />
                  3 new this month
                </p>
              </div>
              
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-medium text-slate-600">Growth Rate</span>
                </div>
                <p className="text-xl font-bold text-slate-900">+{analyticsData.monthlyGrowth}%</p>
                <p className="text-xs text-green-600 flex items-center gap-1">
                  <ArrowUpRight className="w-3 h-3" />
                  Month over month
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-shadow duration-300">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Recent Activity</h3>
                <p className="text-sm text-slate-600">Latest procurement activities</p>
              </div>
            </div>
          </div>
          
          <div className="p-6">
            {analyticsData.recentActivity.length === 0 ? (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No recent activity</p>
              </div>
            ) : (
              <div className="space-y-4">
                {analyticsData.recentActivity.map((activity, index) => (
                  <div
                    key={activity._id}
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                        <Package className="w-4 h-4 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">Order #{activity.orderNumber}</p>
                        <p className="text-sm text-slate-600">{activity.items?.length || 0} items</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-900">₹{(activity.totals?.grandTotal || activity.totalAmount || 0).toLocaleString()}</p>
                      <p className="text-sm text-slate-500">{new Date(activity.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}