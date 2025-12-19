import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import Header from '@/components/Header';
import { Wallet, TrendingUp, AlertTriangle } from 'lucide-react';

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
  const [error, setError] = useState('');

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
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load budget');
    } finally {
      setLoading(false);
    }
  };

  const getUtilizationPercentage = () => {
    if (!budget || budget.allocatedAmount === 0) return 0;
    return ((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1);
  };

  const getUtilizationColor = () => {
    const percentage = Number(getUtilizationPercentage());
    if (percentage >= 90) return 'text-error-600';
    if (percentage >= 75) return 'text-warning-600';
    return 'text-success-600';
  };

  const getProgressColor = () => {
    const percentage = Number(getUtilizationPercentage());
    if (percentage >= 90) return 'bg-error-600';
    if (percentage >= 75) return 'bg-warning-600';
    return 'bg-success-600';
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading budget...</p>
          </div>
        </div>
      </>
    );
  }

  if (error || !budget) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-error-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-brand-navy mb-2">No Budget Allocated</h3>
            <p className="text-slate-600 mb-4">{error || 'Contact your administrator to allocate a budget'}</p>
            <button
              onClick={() => navigate('/home')}
              className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150"
            >
              Back to Home
            </button>
          </div>
        </div>
      </>
    );
  }

  const utilizationPercentage = Number(getUtilizationPercentage());

  return (
    <>
      <Header />
      <div className="min-h-screen py-8">
        <div className="max-w-4xl mx-auto px-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-brand-navy">My Budget</h1>
            <p className="text-slate-600 mt-1">{budget.branchId.branchName} ({budget.branchId.branchCode})</p>
          </div>

          {/* Budget Alert */}
          {utilizationPercentage >= 90 && (
            <div className="bg-error-50 border border-error-200 text-error-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5" />
              <div>
                <p className="font-semibold">Budget Alert!</p>
                <p className="text-sm">You have used {utilizationPercentage}% of your allocated budget. Please contact your administrator.</p>
              </div>
            </div>
          )}

          {utilizationPercentage >= 75 && utilizationPercentage < 90 && (
            <div className="bg-warning-50 border border-warning-200 text-warning-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5" />
              <div>
                <p className="font-semibold">Budget Warning</p>
                <p className="text-sm">You have used {utilizationPercentage}% of your allocated budget.</p>
              </div>
            </div>
          )}

          {/* Budget Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-brand-blue bg-opacity-10 rounded-lg flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-brand-blue" />
                </div>
                <h3 className="text-sm font-medium text-slate-600">Allocated Budget</h3>
              </div>
              <p className="text-3xl font-bold text-brand-navy">₹{budget.allocatedAmount.toLocaleString()}</p>
              <p className="text-xs text-slate-500 mt-1 capitalize">{budget.period} budget</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-error-50 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-error-600" />
                </div>
                <h3 className="text-sm font-medium text-slate-600">Used Budget</h3>
              </div>
              <p className="text-3xl font-bold text-brand-navy">₹{budget.usedAmount.toLocaleString()}</p>
              <p className={`text-xs mt-1 font-medium ${getUtilizationColor()}`}>{utilizationPercentage}% utilized</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-success-50 rounded-lg flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-success-600" />
                </div>
                <h3 className="text-sm font-medium text-slate-600">Available Budget</h3>
              </div>
              <p className="text-3xl font-bold text-brand-navy">₹{budget.availableAmount.toLocaleString()}</p>
              <p className="text-xs text-slate-500 mt-1">Remaining balance</p>
            </div>
          </div>

          {/* Budget Utilization Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-brand-navy mb-4">Budget Utilization</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">Overall Progress</span>
                  <span className={`text-sm font-bold ${getUtilizationColor()}`}>{utilizationPercentage}%</span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-4">
                  <div 
                    className={`h-4 rounded-full transition-all duration-300 ${getProgressColor()}`}
                    style={{ width: `${Math.min(utilizationPercentage, 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                <div>
                  <p className="text-sm text-slate-600 mb-1">Period Start</p>
                  <p className="font-medium text-brand-navy">{new Date(budget.startDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-600 mb-1">Period End</p>
                  <p className="font-medium text-brand-navy">{new Date(budget.endDate).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-brand-navy mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => navigate('/home')}
                className="bg-brand-blue text-white h-12 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150"
              >
                Browse Products
              </button>
              <button
                onClick={() => navigate('/orders')}
                className="bg-slate-100 text-brand-navy h-12 rounded-lg font-semibold hover:bg-slate-200 transition-colors duration-150"
              >
                View My Orders
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
