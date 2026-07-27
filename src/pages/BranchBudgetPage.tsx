import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, AlertTriangle, TrendingUp, Calendar, DollarSign, Activity, ArrowUpRight, ArrowDownRight, Package, FileText, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';

interface Budget {
  _id: string;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
  period: string;
  startDate: string;
  endDate: string;
  branchId: {
    branchName: string;
    branchCode: string;
  };
}

export default function BranchBudgetPage() {
  const navigate = useNavigate();
  const { isBranchUser } = useAuthStore();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isBranchUser()) { navigate('/home'); return; }
    fetchBudget();
  }, []);

  const fetchBudget = async () => {
    try {
      const data = await budgetService.getBranchBudget();
      setBudget(data.budget);
    } catch (err) {
      console.error('Failed to load budget:', err);
    } finally { setLoading(false); }
  };

  const getUtilizationPercentage = () => {
    if (!budget || budget.allocatedAmount === 0) return 0;
    return Number(((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading budget information...</p>
        </div>
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/home')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Budget Overview</h1>
            <p className="text-sm text-slate-500 mt-0.5">Branch budget management</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">No Budget Allocated</h3>
          <p className="text-sm text-slate-500 mb-6">Your branch doesn't have a budget allocated yet. Contact your administrator.</p>
          <button onClick={() => navigate('/home')}
            className="bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-all hover:shadow-lg">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const utilizationPercentage = getUtilizationPercentage();
  const progressColor = utilizationPercentage >= 90 ? 'bg-red-500' : utilizationPercentage >= 75 ? 'bg-amber-500' : 'bg-emerald-500';
  const progressBgColor = utilizationPercentage >= 90 ? 'bg-red-50' : utilizationPercentage >= 75 ? 'bg-amber-50' : 'bg-emerald-50';
  const progressTextColor = utilizationPercentage >= 90 ? 'text-red-700' : utilizationPercentage >= 75 ? 'text-amber-700' : 'text-emerald-700';
  const daysRemaining = Math.max(0, Math.ceil((new Date(budget.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/home')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Budget Overview</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              <span className="inline-flex items-center bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full mr-1.5">{budget.branchId.branchCode}</span>
              {budget.branchId.branchName}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Period</p>
          <p className="text-sm font-semibold text-slate-900">{budget.period}</p>
        </div>
      </div>

      {/* Alert Banners */}
      {utilizationPercentage >= 90 && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-800">Critical Budget Alert</p>
            <p className="text-xs text-red-600 mt-0.5">{utilizationPercentage}% utilized. Immediate action required.</p>
          </div>
        </div>
      )}
      {utilizationPercentage >= 75 && utilizationPercentage < 90 && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Budget Warning</p>
            <p className="text-xs text-amber-600 mt-0.5">{utilizationPercentage}% utilized. Monitor spending closely.</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-sky-500 to-blue-600 rounded-xl flex items-center justify-center shadow-sm">
              <Wallet className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Allocated</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-rose-500 to-red-600 rounded-xl flex items-center justify-center shadow-sm">
              <TrendingUp className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">₹{budget.usedAmount.toLocaleString('en-IN')}</p>
          <div className="flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3 text-red-500" />
            <p className="text-[10px] text-red-600 font-medium">{utilizationPercentage}% used</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">₹{budget.availableAmount.toLocaleString('en-IN')}</p>
          <div className="flex items-center gap-1">
            <ArrowDownRight className="w-3 h-3 text-emerald-500" />
            <p className="text-[10px] text-emerald-600 font-medium">{(100 - utilizationPercentage).toFixed(1)}% left</p>
          </div>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-sm">
              <Calendar className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">{daysRemaining}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Days Remaining</p>
        </div>
      </div>

      {/* Utilization + Period Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Budget Utilization */}
        <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl shadow-md p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-slate-800">Budget Utilization</h2>
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Activity className="w-3.5 h-3.5" /> Real-time
            </div>
          </div>

          <div className="space-y-5">
            {/* Progress Bar */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-700">Overall Progress</span>
                <div>
                  <span className="text-xl font-bold text-slate-900">{utilizationPercentage}%</span>
                  <span className="text-xs text-slate-400 ml-1">utilized</span>
                </div>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                <div className={`h-2.5 rounded-full transition-all duration-500 ${progressColor}`}
                  style={{ width: `${Math.min(utilizationPercentage, 100)}%` }} />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
                <span>Used ₹{budget.usedAmount.toLocaleString('en-IN')}</span>
                <span>₹{budget.allocatedAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Breakdown */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
              <div className={`p-3.5 rounded-xl ${progressBgColor}`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${progressColor}`} />
                  <span className="text-xs font-medium text-slate-600">Used</span>
                </div>
                <p className={`text-sm font-bold ${progressTextColor}`}>₹{budget.usedAmount.toLocaleString('en-IN')}</p>
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="text-xs font-medium text-slate-600">Remaining</span>
                </div>
                <p className="text-sm font-bold text-slate-700">₹{budget.availableAmount.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Period Details */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6">
          <h3 className="text-base font-semibold text-slate-800 mb-4">Period Details</h3>
          <div className="space-y-4">
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Budget Period</p>
              <p className="text-sm font-medium text-slate-900 bg-slate-50 px-3 py-2 rounded-lg">{budget.period}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Start Date</p>
              <p className="text-sm text-slate-900">{new Date(budget.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">End Date</p>
              <p className="text-sm text-slate-900">{new Date(budget.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Time Remaining</p>
              <p className="text-lg font-bold text-slate-900">{daysRemaining} days</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6">
        <h2 className="text-base font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button onClick={() => navigate('/products')}
            className="group flex items-center gap-3 p-3.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-all hover:shadow-md">
            <div className="w-9 h-9 bg-gradient-to-br from-sky-500 to-blue-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <Package className="w-4 h-4 text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800">Browse Products</p>
              <p className="text-[10px] text-slate-400">Explore catalog</p>
            </div>
          </button>
          <button onClick={() => navigate('/orders')}
            className="group flex items-center gap-3 p-3.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all hover:shadow-md">
            <div className="w-9 h-9 bg-gradient-to-br from-slate-600 to-slate-800 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800">View Orders</p>
              <p className="text-[10px] text-slate-400">Order history</p>
            </div>
          </button>
          <button onClick={() => navigate('/cart')}
            className="group flex items-center gap-3 p-3.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-all hover:shadow-md">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800">Shopping Cart</p>
              <p className="text-[10px] text-slate-400">Review items</p>
            </div>
          </button>
          <button onClick={() => navigate('/invoices')}
            className="group flex items-center gap-3 p-3.5 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-xl transition-all hover:shadow-md">
            <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-800">Invoices</p>
              <p className="text-[10px] text-slate-400">Financial records</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
