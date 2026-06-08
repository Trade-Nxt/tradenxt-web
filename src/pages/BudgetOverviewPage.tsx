import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import Header from '@/components/Header';
import { Wallet, TrendingUp, AlertCircle } from 'lucide-react';

interface BudgetSummary {
  totalAllocated: number;
  totalUsed: number;
  totalAvailable: number;
  utilizationPercentage: number;
}

interface BranchBudget {
  _id: string;
  branchId: {
    _id: string;
    branchName: string;
    branchCode: string;
  } | null;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
}

export default function BudgetOverviewPage() {
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [branchBudgets, setBranchBudgets] = useState<BranchBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isMainAdmin()) {
      navigate('/home');
      return;
    }
    fetchBudgetData();
  }, []);

  const fetchBudgetData = async () => {
    try {
      const data = await budgetService.getMainBudget();
      setSummary(data.summary);
      setBranchBudgets(data.branchBudgets || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load budget data');
    } finally {
      setLoading(false);
    }
  };

  const getUtilizationColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600 bg-red-50';
    if (percentage >= 75) return 'text-orange-600 bg-orange-50';
    return 'text-green-600 bg-green-50';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-600';
    if (percentage >= 75) return 'bg-orange-500';
    return 'bg-green-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading budget data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Budget Overview</h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Summary Cards */}
        {summary && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-sm font-medium text-gray-600">Total Allocated</h3>
                </div>
                <p className="text-2xl font-bold text-gray-900">₹{summary.totalAllocated.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-red-600" />
                  </div>
                  <h3 className="text-sm font-medium text-gray-600">Total Used</h3>
                </div>
                <p className="text-2xl font-bold text-gray-900">₹{summary.totalUsed.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-green-600" />
                  </div>
                  <h3 className="text-sm font-medium text-gray-600">Available</h3>
                </div>
                <p className="text-2xl font-bold text-gray-900">₹{summary.totalAvailable.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getUtilizationColor(summary.utilizationPercentage)}`}>
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-medium text-gray-600">Utilization</h3>
                </div>
                <p className="text-2xl font-bold text-gray-900">{summary.utilizationPercentage}%</p>
              </div>
            </div>
        )}

        {/* Branch Budgets Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Branch-wise Budget Allocation</h2>
            </div>

            {branchBudgets.length === 0 ? (
              <div className="p-12 text-center">
                <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Budgets Allocated</h3>
                <p className="text-gray-600">Allocate budgets to branches to get started</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Branch</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Code</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">Allocated</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">Used</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">Available</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">Utilization</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-600 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {branchBudgets.map((budget) => {
                      const utilization = budget.allocatedAmount > 0 
                        ? ((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1)
                        : '0';
                      
                      return (
                        <tr key={budget._id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-medium text-gray-900">
                              {budget.branchId ? budget.branchId.branchName : 'Unassigned Branch'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {budget.branchId ? budget.branchId.branchCode : 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-gray-900">
                            ₹{budget.allocatedAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-red-600">
                            ₹{budget.usedAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-green-600">
                            ₹{budget.availableAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                                <div 
                                  className={`h-2 rounded-full ${getProgressColor(Number(utilization))}`}
                                  style={{ width: `${Math.min(Number(utilization), 100)}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium text-gray-700">{utilization}%</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            {budget.branchId ? (
                              <button
                                onClick={() => navigate(`/branches/${budget.branchId._id}/budget?from=/budget-overview`)}
                                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                              >
                                Manage
                              </button>
                            ) : (
                              <span className="text-gray-400 text-sm">No Branch</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
      </div>
    </div>
  );
}
