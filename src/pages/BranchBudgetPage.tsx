import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, AlertTriangle, TrendingUp, Calendar, DollarSign, Activity, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import Header from '@/components/Header';
import KPICard from '@/components/ui/KPICard';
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
  const { user, isBranchUser } = useAuthStore();
  const [budget, setBudget] = useState<Budget | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isBranchUser() || !user?.branchId) {
      navigate('/home');
      return;
    }
    fetchBudget();
  }, []);

  const fetchBudget = async () => {
    try {
      const data = await budgetService.getBranchBudget(user?.branchId || '');
      setBudget(data.budget);
    } catch (err) {
      console.error('Failed to load budget:', err);
    } finally {
      setLoading(false);
    }
  };

  const getUtilizationPercentage = () => {
    if (!budget || budget.allocatedAmount === 0) return 0;
    return ((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">Loading budget information...</p>
            <p className="text-sm text-slate-500 mt-1">Please wait while we fetch your data</p>
          </div>
        </div>
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-3">No Budget Allocated</h3>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Your branch doesn't have a budget allocated yet. Please contact your administrator to set up your budget allocation.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('/home')}
                className="px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-lg transition-colors duration-200 shadow-sm"
              >
                Back to Dashboard
              </button>
              <button className="px-6 py-3 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded-lg border border-slate-300 transition-colors duration-200">
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const utilizationPercentage = Number(getUtilizationPercentage());
  const progressColor = utilizationPercentage >= 90 ? 'bg-red-500' : utilizationPercentage >= 75 ? 'bg-orange-500' : 'bg-green-500';
  const progressBgColor = utilizationPercentage >= 90 ? 'bg-red-50' : utilizationPercentage >= 75 ? 'bg-orange-50' : 'bg-green-50';
  const progressTextColor = utilizationPercentage >= 90 ? 'text-red-700' : utilizationPercentage >= 75 ? 'text-orange-700' : 'text-green-700';

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <nav className="flex items-center space-x-2 text-sm text-slate-500 mb-2">
                <button onClick={() => navigate('/home')} className="hover:text-slate-700">Dashboard</button>
                <span>/</span>
                <span className="text-slate-900 font-medium">Budget Management</span>
              </nav>
              <h1 className="text-3xl font-bold text-slate-900">Budget Overview</h1>
              <p className="text-slate-600 mt-2 flex items-center gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                  {budget.branchId.branchCode}
                </span>
                {budget.branchId.branchName}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm text-slate-500">Current Period</p>
                <p className="font-semibold text-slate-900">{budget.period}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Alert Banners */}
        {utilizationPercentage >= 90 && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-8 rounded-r-lg">
            <div className="flex items-start">
              <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-red-800">Critical Budget Alert</h3>
                <p className="text-sm text-red-700 mt-1">
                  You have used {utilizationPercentage}% of your allocated budget. Immediate action required to avoid overspending.
                </p>
              </div>
            </div>
          </div>
        )}

        {utilizationPercentage >= 75 && utilizationPercentage < 90 && (
          <div className="bg-orange-50 border-l-4 border-orange-400 p-4 mb-8 rounded-r-lg">
            <div className="flex items-start">
              <AlertTriangle className="w-5 h-5 text-orange-400 mt-0.5 mr-3 flex-shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-orange-800">Budget Warning</h3>
                <p className="text-sm text-orange-700 mt-1">
                  You have used {utilizationPercentage}% of your allocated budget. Consider monitoring your spending closely.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Total Allocated</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">₹{budget.allocatedAmount.toLocaleString()}</p>
                <p className="text-xs text-slate-500 mt-1">Current period budget</p>
              </div>
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                <Wallet className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Amount Used</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">₹{budget.usedAmount.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-1">
                  <ArrowUpRight className="w-3 h-3 text-red-500" />
                  <p className="text-xs text-red-600 font-medium">{utilizationPercentage}% utilized</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Available Balance</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">₹{budget.availableAmount.toLocaleString()}</p>
                <div className="flex items-center gap-1 mt-1">
                  <ArrowDownRight className="w-3 h-3 text-green-500" />
                  <p className="text-xs text-green-600 font-medium">{(100 - utilizationPercentage).toFixed(1)}% remaining</p>
                </div>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition-shadow duration-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">Days Remaining</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {Math.max(0, Math.ceil((new Date(budget.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))}
                </p>
                <p className="text-xs text-slate-500 mt-1">Until period end</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Progress Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Budget Utilization */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900">Budget Utilization</h2>
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-slate-400" />
                <span className="text-sm text-slate-500">Real-time tracking</span>
              </div>
            </div>
            
            <div className="space-y-6">
              {/* Main Progress Bar */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium text-slate-700">Overall Progress</span>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-slate-900">{utilizationPercentage}%</span>
                    <span className="text-sm text-slate-500 ml-1">utilized</span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                  <div 
                    className={`h-3 rounded-full transition-all duration-500 ${progressColor}`}
                    style={{ width: `${Math.min(utilizationPercentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-slate-500 mt-2">
                  <span>₹0</span>
                  <span>₹{budget.allocatedAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Spending Breakdown */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                <div className={`p-4 rounded-lg ${progressBgColor}`}>
                  <div className="flex items-center gap-2 mb-2">
                    <div className={`w-3 h-3 rounded-full ${progressColor}`}></div>
                    <span className="text-sm font-medium text-slate-700">Used Amount</span>
                  </div>
                  <p className={`text-lg font-bold ${progressTextColor}`}>₹{budget.usedAmount.toLocaleString()}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 rounded-full bg-slate-300"></div>
                    <span className="text-sm font-medium text-slate-700">Remaining</span>
                  </div>
                  <p className="text-lg font-bold text-slate-700">₹{budget.availableAmount.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Period Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Period Details</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">Budget Period</p>
                <p className="text-sm text-slate-900 bg-slate-50 px-3 py-2 rounded-md">{budget.period}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">Start Date</p>
                <p className="text-sm text-slate-900">{new Date(budget.startDate).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-slate-600 mb-1">End Date</p>
                <p className="text-sm text-slate-900">{new Date(budget.endDate).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}</p>
              </div>
              <div className="pt-3 border-t border-slate-200">
                <p className="text-sm font-medium text-slate-600 mb-1">Time Remaining</p>
                <p className="text-lg font-bold text-slate-900">
                  {Math.max(0, Math.ceil((new Date(budget.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))} days
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Quick Actions */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/products')}
              className="group p-4 bg-primary-50 hover:bg-primary-100 border border-primary-200 rounded-lg transition-all duration-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <Package className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-primary-900">Browse Products</p>
                  <p className="text-xs text-primary-700">Explore catalog</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => navigate('/orders')}
              className="group p-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-all duration-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-slate-900">View Orders</p>
                  <p className="text-xs text-slate-600">Order history</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => navigate('/cart')}
              className="group p-4 bg-green-50 hover:bg-green-100 border border-green-200 rounded-lg transition-all duration-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <Wallet className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-green-900">Shopping Cart</p>
                  <p className="text-xs text-green-700">Review items</p>
                </div>
              </div>
            </button>
            
            <button
              onClick={() => navigate('/invoices')}
              className="group p-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-all duration-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <Activity className="w-5 h-5 text-white" />
                </div>
                <div className="text-left">
                  <p className="font-semibold text-blue-900">Invoices</p>
                  <p className="text-xs text-blue-700">Financial records</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
