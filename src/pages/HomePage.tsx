import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingCart, Package, Wallet, BarChart3, ChevronRight, TrendingUp,
  Users, Target, Award, Building2, CheckCircle2, Clock,
  Truck, AlertCircle
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { budgetService } from '@/services/budgetService';
import { branchService } from '@/services/branchService';
import MiniAnalytics from '@/components/MiniAnalytics';

export default function HomePage() {
  const navigate = useNavigate();
  const { user, isBranchAdmin, isCentralAdmin } = useAuthStore();
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [budgetData, setBudgetData] = useState<any>(null);
  const [branchInfo, setBranchInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersRes = await orderService.getOrders();
        setRecentOrders((ordersRes.orders || []).slice(0, 5));

        if (isBranchAdmin() && user?.branchId) {
          try {
            const budgetRes = await budgetService.getBranchBudget();
            setBudgetData(budgetRes.budget);
          } catch { /* silent */ }
          try {
            const branchRes = await branchService.getBranchById(user.branchId);
            setBranchInfo(branchRes.branch || branchRes);
          } catch { /* silent */ }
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
      <div className="flex items-center justify-center h-64">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const budgetUsedPercent = budgetData
    ? Math.min(100, ((budgetData.allocated - budgetData.available) / budgetData.allocated) * 100)
    : 0;

  const pendingOrders = recentOrders.filter(o => ['pending', 'pending_approval'].includes(o.status)).length;
  const inProgressOrders = recentOrders.filter(o => ['approved', 'processing', 'shipped'].includes(o.status)).length;
  const completedOrders = recentOrders.filter(o => o.status === 'delivered').length;

  const statCards = [
    { title: 'Total Orders', value: recentOrders.length, icon: Package, textColor: 'text-primary-600', bgColor: 'bg-primary-50' },
    { title: 'Pending Action', value: pendingOrders, icon: Clock, textColor: 'text-amber-600', bgColor: 'bg-amber-50', urgent: pendingOrders > 0 },
    { title: 'In Progress', value: inProgressOrders, icon: Truck, textColor: 'text-violet-600', bgColor: 'bg-violet-50' },
    { title: 'Completed', value: completedOrders, icon: CheckCircle2, textColor: 'text-emerald-600', bgColor: 'bg-emerald-50' },
  ];

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800',
      pending_approval: 'bg-amber-100 text-amber-800',
      approved: 'bg-sky-100 text-sky-800',
      processing: 'bg-blue-100 text-blue-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-emerald-100 text-emerald-800',
      rejected: 'bg-red-100 text-red-800',
      cancelled: 'bg-slate-100 text-slate-800',
    };
    return styles[status] || 'bg-slate-100 text-slate-800';
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Overview Header */}
      <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-md hover:shadow-lg transition-all duration-300">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-1">
              Overview
            </h1>
            <p className="text-slate-500 text-sm">
              Here's your procurement overview for today
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            {isBranchAdmin() && branchInfo && (
              <span className="flex items-center gap-1.5 bg-primary/10 border border-primary/30 text-primary text-xs font-semibold px-3 py-1.5 rounded-full">
                <Target className="w-3.5 h-3.5" />
                {branchInfo.branchName || branchInfo.companyName}
              </span>
            )}
            {isCentralAdmin() && (
              <span className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-500 to-purple-600 text-white text-xs font-bold px-4 py-2 rounded-full shadow-brand">
                <Award className="w-3.5 h-3.5" />
                Central Admin
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer ${stat.urgent ? 'ring-2 ring-amber-400' : ''}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              </div>
              <div className={`${stat.bgColor} p-3.5 rounded-2xl shadow-sm`}>
                <stat.icon className={`w-5 h-5 ${stat.textColor}`} />
              </div>
            </div>
            {stat.urgent && (
              <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-600 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                Requires attention
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Budget Card */}
        {(isBranchAdmin() && budgetData) ? (
          <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 gradient-brand rounded-xl flex items-center justify-center shadow-brand">
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Budget Overview</h3>
                  <p className="text-xs text-slate-500">Current period</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/branch-budget')}
                className="text-xs text-primary font-semibold hover:underline"
              >
                View Details
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-[11px] text-slate-500 mb-0.5">Allocated</p>
                <p className="font-bold text-slate-900 text-sm">₹{budgetData.allocated?.toLocaleString('en-IN')}</p>
              </div>
              <div className="bg-emerald-50 rounded-lg p-3">
                <p className="text-[11px] text-slate-500 mb-0.5">Available</p>
                <p className="font-bold text-emerald-700 text-sm">₹{budgetData.available?.toLocaleString('en-IN')}</p>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-slate-600 font-medium">Utilization</span>
                <span className="font-bold text-slate-900">{budgetUsedPercent.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-700 ${
                    budgetUsedPercent >= 90 ? 'bg-gradient-to-r from-red-500 to-red-600'
                    : budgetUsedPercent >= 75 ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                    : 'gradient-brand'
                  }`}
                  style={{ width: `${budgetUsedPercent}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 mb-0.5">Delivery Rate</p>
                <p className="text-3xl font-bold text-slate-900">
                  {recentOrders.length > 0 ? Math.round((completedOrders / recentOrders.length) * 100) : 0}%
                </p>
              </div>
              <div className="bg-emerald-50 p-3 rounded-xl">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
        )}
        <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 mb-0.5">Approval Rate</p>
              <p className="text-3xl font-bold text-slate-900">
                {recentOrders.length > 0
                  ? Math.round((recentOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length / recentOrders.length) * 100)
                  : 0}%
              </p>
            </div>
            <div className="bg-violet-50 p-3 rounded-xl">
              <BarChart3 className="w-6 h-6 text-violet-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5">
        <h2 className="text-base font-bold text-slate-900 mb-3">Quick Actions</h2>
        <div className={`grid gap-3 ${isBranchAdmin() ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}`}>
          <button
            onClick={() => navigate('/products')}
            className="group relative overflow-hidden bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl p-4 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
              <ShoppingCart className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-bold text-white block">Browse Catalog</span>
            <span className="text-[10px] text-white/70 mt-0.5 block">Explore products</span>
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-bl-full" />
          </button>
          <button
            onClick={() => navigate('/orders')}
            className="group relative overflow-hidden bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-4 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-bold text-white block">View Orders</span>
            <span className="text-[10px] text-white/70 mt-0.5 block">Track requisitions</span>
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-bl-full" />
          </button>
          <button
            onClick={() => navigate(isBranchAdmin() ? '/branch-budget' : '/budget-overview')}
            className="group relative overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-sm font-bold text-white block">Budget Overview</span>
            <span className="text-[10px] text-white/70 mt-0.5 block">Track spending</span>
            <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-bl-full" />
          </button>
          {isCentralAdmin() && (
            <button
              onClick={() => navigate('/manage-users')}
              className="group relative overflow-hidden bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-4 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mb-3">
                <Users className="w-5 h-5 text-white" />
              </div>
              <span className="text-sm font-bold text-white block">Manage Users</span>
              <span className="text-[10px] text-white/70 mt-0.5 block">Team management</span>
              <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-bl-full" />
            </button>
          )}
        </div>
      </div>

      {/* Mini Analytics */}
      <MiniAnalytics />

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Recent Orders</h2>
            <button
              onClick={() => navigate('/orders')}
              className="flex items-center gap-1 text-xs text-primary font-semibold hover:underline"
            >
              View All <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="w-12 h-12 gradient-brand rounded-xl flex items-center justify-center mx-auto mb-3 shadow-brand">
                <Package className="w-6 h-6 text-white" />
              </div>
              <p className="text-slate-500 text-sm mb-4">No orders yet. Start by browsing the catalog.</p>
              <button
                onClick={() => navigate('/products')}
                className="inline-flex items-center gap-2 gradient-brand text-white px-4 py-2 rounded-lg text-sm font-medium shadow-brand hover:opacity-90 transition-all"
              >
                <ShoppingCart className="w-4 h-4" /> Browse Catalog
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {recentOrders.map((order) => (
                <div
                  key={order._id}
                  onClick={() => navigate(`/orders/${order._id}`)}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="w-10 h-10 gradient-brand rounded-full flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Package className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm">{order.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {order.items?.length || 0} items
                      {order.createdAt && ` · ${new Date(order.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`}
                      {' · '}{isBranchAdmin() ? '***' : `₹${(order.totals?.grandTotal ?? 0).toLocaleString('en-IN')}`}
                    </p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${getStatusBadge(order.status)}`}>
                    {order.status?.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Admin Shortcuts */}
          {isCentralAdmin() && (
            <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 text-sm">Admin Centre</h3>
              </div>
              <div className="p-2">
                {[
                  { label: 'Pending Approvals', path: '/pending-approvals', icon: CheckCircle2, color: 'text-amber-600 bg-amber-50' },
                  { label: 'Manage Branches', path: '/branches', icon: Building2, color: 'text-primary-600 bg-primary-50' },
                  { label: 'Manage Users', path: '/manage-users', icon: Users, color: 'text-violet-600 bg-violet-50' },
                  { label: 'Analytics', path: '/analytics', icon: BarChart3, color: 'text-emerald-600 bg-emerald-50' },
                ].map((item) => (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 transition-colors group"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${item.color}`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">{item.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 ml-auto group-hover:text-slate-500 transition-colors" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Performance Snapshot */}
          <div className="bg-white rounded-2xl shadow-md border border-slate-100 hover:shadow-lg transition-shadow duration-300 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 gradient-brand rounded-lg flex items-center justify-center shadow-brand">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Performance</h3>
                <p className="text-[11px] text-slate-500">This period</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Orders Placed</span>
                  <span className="font-bold text-slate-900">{recentOrders.length}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full gradient-brand transition-all duration-700"
                    style={{ width: `${Math.min(100, (recentOrders.length / 10) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Delivery Rate</span>
                  <span className="font-bold text-slate-900">
                    {recentOrders.length > 0 ? Math.round((completedOrders / recentOrders.length) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-emerald-500 transition-all duration-700"
                    style={{ width: `${recentOrders.length > 0 ? (completedOrders / recentOrders.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-500">Approval Rate</span>
                  <span className="font-bold text-slate-900">
                    {recentOrders.length > 0
                      ? Math.round((recentOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length / recentOrders.length) * 100)
                      : 0}%
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-violet-500 transition-all duration-700"
                    style={{ width: `${recentOrders.length > 0 ? (recentOrders.filter(o => ['approved','processing','shipped','delivered'].includes(o.status)).length / recentOrders.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
