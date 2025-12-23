import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, AlertTriangle } from 'lucide-react';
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
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading budget...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!budget) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Budget Allocated</h3>
            <p className="text-gray-600 mb-4">Contact your administrator to allocate a budget</p>
            <button
              onClick={() => navigate('/home')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const utilizationPercentage = Number(getUtilizationPercentage());
  const progressColor = utilizationPercentage >= 90 ? 'bg-red-600' : utilizationPercentage >= 75 ? 'bg-orange-500' : 'bg-green-600';

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">My Budget</h1>
          <p className="text-gray-600 mt-1">{budget.branchId.branchName} ({budget.branchId.branchCode})</p>
        </div>

        {/* Alerts */}
        {utilizationPercentage >= 90 && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5" />
            <div>
              <p className="font-semibold">Budget Alert!</p>
              <p className="text-sm">You have used {utilizationPercentage}% of your allocated budget.</p>
            </div>
          </div>
        )}

        {utilizationPercentage >= 75 && utilizationPercentage < 90 && (
          <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 rounded-lg mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5" />
            <div>
              <p className="font-semibold">Budget Warning</p>
              <p className="text-sm">You have used {utilizationPercentage}% of your allocated budget.</p>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <KPICard
            label="Allocated Budget"
            value={`₹${budget.allocatedAmount.toLocaleString()}`}
            icon={Wallet}
          />
          <KPICard
            label="Used Budget"
            value={`₹${budget.usedAmount.toLocaleString()}`}
          />
          <KPICard
            label="Available Budget"
            value={`₹${budget.availableAmount.toLocaleString()}`}
          />
        </div>

        {/* Progress */}
        <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Budget Utilization</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                <span className="text-sm font-bold text-gray-900">{utilizationPercentage}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-4">
                <div 
                  className={`h-4 rounded-full transition-all ${progressColor}`}
                  style={{ width: `${Math.min(utilizationPercentage, 100)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200">
              <div>
                <p className="text-sm text-gray-600 mb-1">Period Start</p>
                <p className="font-medium text-gray-900">{new Date(budget.startDate).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Period End</p>
                <p className="font-medium text-gray-900">{new Date(budget.endDate).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => navigate('/products')}
              className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium"
            >
              Browse Products
            </button>
            <button
              onClick={() => navigate('/orders')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-900 py-3 rounded-lg font-medium"
            >
              View My Orders
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
