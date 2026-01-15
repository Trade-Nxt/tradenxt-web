import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingCart, Package, Wallet, BarChart3, ChevronRight, TrendingUp, Users, Clock, Star, ArrowUpRight, Zap, Target, Award, MapPin, Mail, Phone, Globe, Building2 } from 'lucide-react';
import Header from '@/components/Header';
import ActionCard from '@/components/ui/ActionCard';
import OrderCard from '@/components/ui/OrderCard';
import KPICard from '@/components/ui/KPICard';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';
import { branchService } from '@/services/branchService';

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isBranchUser, isMainAdmin, isBranchAdmin, isCentralAdmin } = useAuthStore();
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [branchInfo, setBranchInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersRes = await orderService.getOrders();
        setRecentOrders((ordersRes.orders || []).slice(0, 5));

        // Fetch branch-specific data for branch admins
        if (isBranchAdmin() && user?.branchId) {
          try {
            const budgetRes = await budgetService.getBranchBudget();
            setBudgetData(budgetRes.budget);
          } catch (err) {
            console.log('Budget data not available');
          }
          
          try {
            const branchRes = await branchService.getBranchById(user.branchId);
            setBranchInfo(branchRes.branch || branchRes);
          } catch (err) {
            console.log('Branch info not available');
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [isBranchAdmin, user?.branchId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
            <p className="text-slate-600 font-medium text-lg">Loading your dashboard...</p>
            <p className="text-slate-500 text-sm mt-2">Please wait while we prepare your workspace</p>
          </div>
        </div>
      </div>
    );
  }

  const budgetUsedPercent = budgetData 
    ? ((budgetData.allocated - budgetData.available) / budgetData.allocated * 100).toFixed(0)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Welcome Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-primary-600 via-blue-600 to-indigo-600 rounded-2xl p-8 mb-8 shadow-xl">
          <div className="absolute inset-0 bg-black opacity-10"></div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -translate-y-32 translate-x-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-5 rounded-full translate-y-24 -translate-x-24"></div>
          
          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
              <div className="mb-6 lg:mb-0">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
                      Welcome to TradeNXT, {user?.firstName}!
                    </h1>
                    <p className="text-blue-100 text-lg">Ready to streamline your procurement process?</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-4 mt-6">
                  <div className="flex items-center gap-2 text-white bg-white bg-opacity-20 px-4 py-2 rounded-lg">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {new Date().toLocaleDateString('en-IN', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>
                  {isBranchAdmin() && (
                    <>
                      <div className="flex items-center gap-2 text-white bg-white bg-opacity-20 px-4 py-2 rounded-lg">
                        <Target className="w-4 h-4" />
                        <span className="text-sm font-medium">Branch Admin</span>
                      </div>
                      {branchInfo && (
                        <div className="flex items-center gap-2 text-white bg-white bg-opacity-20 px-4 py-2 rounded-lg">
                          <Building2 className="w-4 h-4" />
                          <span className="text-sm font-medium">{branchInfo.branchName || branchInfo.companyName}</span>
                        </div>
                      )}
                    </>
                  )}
                  {isCentralAdmin() && (
                    <div className="flex items-center gap-2 text-white bg-white bg-opacity-20 px-4 py-2 rounded-lg">
                      <Award className="w-4 h-4" />
                      <span className="text-sm font-medium">Central Administrator</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => navigate('/products')}
                  className="flex items-center gap-2 bg-white text-primary-600 px-6 py-3 rounded-xl font-semibold hover:bg-blue-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <Zap className="w-5 h-5" />
                  Start Shopping
                </button>
                <button
                  onClick={() => navigate('/orders')}
                  className="flex items-center gap-2 bg-white bg-opacity-20 text-white px-6 py-3 rounded-xl font-semibold hover:bg-opacity-30 transition-all duration-200 border border-white border-opacity-30"
                >
                  <Package className="w-5 h-5" />
                  View Orders
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Quick Actions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-primary-500 to-blue-500 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            Quick Actions
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-blue-300 transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <ShoppingCart className="w-7 h-7 text-white" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Browse Catalog</h3>
              <p className="text-slate-600 text-sm mb-4">Explore our extensive product catalog</p>
              <button
                onClick={() => navigate('/products')}
                className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
              >
                Explore Now
              </button>
            </div>

            <div className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-green-300 transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Wallet className="w-7 h-7 text-white" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-green-500 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Budget Overview</h3>
              <p className="text-slate-600 text-sm mb-4">View comprehensive budget insights</p>
              <button
                onClick={() => navigate(isBranchAdmin() ? '/branch-budget' : '/budget-overview')}
                className="w-full bg-green-50 hover:bg-green-100 text-green-700 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
              >
                View Budget
              </button>
            </div>

            {isBranchAdmin() && (
              <div className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-orange-300 transform hover:-translate-y-1">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Wallet className="w-7 h-7 text-white" />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-orange-500 transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Budget Status</h3>
                <p className="text-slate-600 text-sm mb-4">Monitor your budget allocation</p>
                <button
                  onClick={() => navigate('/branch-budget')}
                  className="w-full bg-orange-50 hover:bg-orange-100 text-orange-700 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
                >
                  Check Budget
                </button>
              </div>
            )}

            {isCentralAdmin() && (
              <div className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-purple-300 transform hover:-translate-y-1">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <Users className="w-7 h-7 text-white" />
                  </div>
                  <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-purple-500 transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Manage Users</h3>
                <p className="text-slate-600 text-sm mb-4">Add and manage system users</p>
                <button
                  onClick={() => navigate('/manage-users')}
                  className="w-full bg-purple-50 hover:bg-purple-100 text-purple-700 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
                >
                  Manage Users
                </button>
              </div>
            )}

            <div className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 hover:border-indigo-300 transform hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <div className="w-14 h-14 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <BarChart3 className="w-7 h-7 text-white" />
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Analytics</h3>
              <p className="text-slate-600 text-sm mb-4">View reports and insights</p>
              <button
                onClick={() => navigate('/analytics')}
                className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-2 px-4 rounded-lg font-medium text-sm transition-colors"
              >
                View Reports
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Orders - Enhanced */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">Recent Requisitions</h2>
                      <p className="text-sm text-slate-600">Your latest procurement activities</p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/orders')}
                    className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-semibold bg-primary-50 hover:bg-primary-100 px-4 py-2 rounded-lg transition-colors"
                  >
                    View All
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="p-6">
                {recentOrders.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Package className="w-10 h-10 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-2">No requisitions yet</h3>
                    <p className="text-slate-600 mb-6">Start by browsing our product catalog</p>
                    <button
                      onClick={() => navigate('/products')}
                      className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors shadow-lg hover:shadow-xl"
                    >
                      Browse Products
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentOrders.map((order, index) => (
                      <div
                        key={order._id}
                        className="group p-4 border border-slate-200 rounded-xl hover:border-primary-300 hover:shadow-md transition-all duration-200 cursor-pointer"
                        onClick={() => navigate(`/orders/${order._id}`)}
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        <OrderCard
                          orderNumber={order.orderNumber}
                          itemsDescription={`${order.items?.length || 0} items`}
                          amount={order.totals?.grandTotal || order.totalAmount || 0}
                          status={order.status}
                          date={new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                          onClick={() => navigate(`/orders/${order._id}`)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Enhanced Sidebar */}
          <div className="space-y-6">
            {/* Budget Card - Enhanced */}
            {isBranchAdmin() && budgetData && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-shadow duration-300">
                <div className="p-6 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Budget Overview</h3>
                      <p className="text-sm text-slate-600">Current period status</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 rounded-lg p-4">
                      <p className="text-xs font-medium text-slate-600 mb-1">Allocated</p>
                      <p className="text-lg font-bold text-slate-900">₹{budgetData.allocated?.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-4">
                      <p className="text-xs font-medium text-slate-600 mb-1">Available</p>
                      <p className="text-lg font-bold text-green-600">₹{budgetData.available?.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-slate-700">Budget Utilization</span>
                      <span className="text-sm font-bold text-slate-900">{budgetUsedPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full transition-all duration-500 ${
                          Number(budgetUsedPercent) >= 90
                            ? 'bg-gradient-to-r from-red-500 to-red-600'
                            : Number(budgetUsedPercent) >= 75
                            ? 'bg-gradient-to-r from-orange-500 to-orange-600'
                            : 'bg-gradient-to-r from-green-500 to-green-600'
                        }`}
                        style={{ width: `${budgetUsedPercent}%` }}
                      />
                    </div>
                  </div>
                  
                  <button
                    onClick={() => navigate('/branch-budget')}
                    className="w-full bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white py-3 px-4 rounded-lg font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
            )}

            {/* Enhanced Quick Links */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-shadow duration-300">
              <div className="p-6 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Quick Links</h3>
                    <p className="text-sm text-slate-600">Frequently used actions</p>
                  </div>
                </div>
              </div>
              
              <div className="p-6 space-y-2">
                {[
                  { label: 'Browse Catalog', path: '/products', icon: ShoppingCart },
                  { label: 'View Cart', path: '/cart', icon: Package },
                  { label: 'Order History', path: '/orders', icon: Clock },
                  ...(isCentralAdmin() ? [{ label: 'Manage Users', path: '/manage-users', icon: Users }] : [])
                ].map((link, index) => (
                  <button
                    key={link.path}
                    onClick={() => navigate(link.path)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-slate-700 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all duration-200 group"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <link.icon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    <span className="font-medium">{link.label}</span>
                    <ChevronRight className="w-4 h-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </div>

            {/* Performance Stats */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Performance</h3>
                  <p className="text-slate-300 text-sm">This month's activity</p>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-2xl font-bold">{recentOrders.length}</p>
                  <p className="text-slate-300 text-sm">Orders Placed</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">98%</p>
                  <p className="text-slate-300 text-sm">Success Rate</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Compact Professional Footer */}
      <footer className="bg-slate-900 text-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:justify-between gap-8">
            {/* Company Info - Left Side */}
            <div className="lg:w-2/3">
              <div className="flex items-center gap-3 mb-4">
                <img 
                  src="/images/logo.png" 
                  alt="TradeNXT" 
                  className="h-12 w-auto object-contain"
                />
              </div>
              <p className="text-slate-300 text-sm leading-relaxed mb-3">
                TradeNXT is a Multi-Tenant B2B SaaS Platform designed to streamline centralized procurement of consumables for Indian Enterprise clients. The platform transforms fragmented procurement processes into a unified, data-driven ecosystem that delivers up to ₹10-25 lakh in annual savings per enterprise.
              </p>
              <p className="text-primary-400 font-medium text-sm">
                TradeNXT | A ProcurAI Technologies's Initiative
              </p>
            </div>

            {/* Contact Information - Right Side */}
            <div className="lg:w-1/3">
              <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
              <div className="space-y-3">
                <p className="text-white font-medium text-sm">ProcurAI Technologies Pvt. Ltd.</p>
                
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-primary-400 mt-0.5 flex-shrink-0" />
                  <div className="text-slate-300 text-sm">
                    <p>HQ: Easy Works Space, #349-354 3rd Floor,</p>
                    <p>JMD Megapolis, Sohna Road, Sector 48,</p>
                    <p>Gurgaon 122018, Haryana, India</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-primary-400" />
                    <a href="mailto:hello@procurai.tech" className="text-slate-300 hover:text-white transition-colors text-sm">
                      hello@procurai.tech
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary-400" />
                    <a href="mailto:tradenxt@procur.tech" className="text-slate-300 hover:text-white transition-colors text-sm">
                      tradenxt@procur.tech
                    </a>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary-400" />
                    <span className="text-slate-300 text-sm">+91-8884020208</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Copyright and Legal */}
          <div className="border-t border-slate-700 mt-6 pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-slate-400 text-xs">
                © 2025 ProcurAI Technologies Pvt. Ltd. All rights reserved.
              </div>
              <div className="flex flex-wrap gap-4 text-xs">
                <button className="text-slate-400 hover:text-white transition-colors">
                  Terms & Conditions
                </button>
                <button className="text-slate-400 hover:text-white transition-colors">
                  Privacy Policy
                </button>
                <button className="text-slate-400 hover:text-white transition-colors">
                  Disclaimer
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}