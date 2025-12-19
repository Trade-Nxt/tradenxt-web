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
  };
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
    if (percentage >= 90) return 'text-error-600 bg-error-50';
    if (percentage >= 75) return 'text-warning-600 bg-warning-50';
    return 'text-success-600 bg-success-50';
  };

  const getProgressColor = (percentage: number) => {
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
            <p className="text-slate-500">Loading budget data...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen py-8">
        <div className="max-w-7xl mx-auto px-6">
          <h1 className="text-3xl font-bold text-brand-navy mb-6">Budget Overview</h1>

          {error && (
            <div className="bg-error-50 border border-error-200 text-error-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* Summary Cards */}
          {summary && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-brand-blue bg-opacity-10 rounded-lg flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-brand-blue" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-600">Total Allocated</h3>
                </div>
                <p className="text-2xl font-bold text-brand-navy">₹{summary.totalAllocated.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-error-50 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-error-600" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-600">Total Used</h3>
                </div>
                <p className="text-2xl font-bold text-brand-navy">₹{summary.totalUsed.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-success-50 rounded-lg flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-success-600" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-600">Available</h3>
                </div>
                <p className="text-2xl font-bold text-brand-navy">₹{summary.totalAvailable.toLocaleString()}</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getUtilizationColor(summary.utilizationPercentage)}`}>
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-medium text-slate-600">Utilization</h3>
                </div>
                <p className="text-2xl font-bold text-brand-navy">{summary.utilizationPercentage}%</p>
              </div>
            </div>
          )}

          {/* Branch Budgets Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-brand-navy">Branch-wise Budget Allocation</h2>
            </div>

            {branchBudgets.length === 0 ? (
              <div className="p-12 text-center">
                <Wallet className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-brand-navy mb-2">No Budgets Allocated</h3>
                <p className="text-slate-600">Allocate budgets to branches to get started</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Branch</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Code</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">Allocated</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">Used</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">Available</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">Utilization</th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-slate-600 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {branchBudgets.map((budget) => {
                      const utilization = budget.allocatedAmount > 0 
                        ? ((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1)
                        : '0';
                      
                      return (
                        <tr key={budget._id} className="hover:bg-slate-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="font-medium text-brand-navy">{budget.branchId.branchName}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                            {budget.branchId.branchCode}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right font-medium text-brand-navy">
                            ₹{budget.allocatedAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-error-600">
                            ₹{budget.usedAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-success-600">
                            ₹{budget.availableAmount.toLocaleString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-200 rounded-full h-2 max-w-[100px]">
                                <div 
                                  className={`h-2 rounded-full ${getProgressColor(Number(utilization))}`}
                                  style={{ width: `${Math.min(Number(utilization), 100)}%` }}
                                />
                              </div>
                              <span className="text-sm font-medium text-slate-700">{utilization}%</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <button
                              onClick={() => navigate(`/branches/${budget.branchId._id}/budget`)}
                              className="text-brand-blue hover:text-blue-700 text-sm font-medium"
                            >
                              Manage
                            </button>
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
    </>
  );
}
