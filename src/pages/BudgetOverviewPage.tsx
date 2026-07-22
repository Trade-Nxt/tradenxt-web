import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import { Wallet, TrendingUp, AlertCircle, Building2, IndianRupee, PieChart, ArrowRight, Settings } from 'lucide-react';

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

interface HQBudget {
  _id: string;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
}

export default function BudgetOverviewPage() {
  const navigate = useNavigate();
  const { isHQAdmin, isCentralAdmin, user } = useAuthStore();
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [branchBudgets, setBranchBudgets] = useState<BranchBudget[]>([]);
  const [hqBudget, setHqBudget] = useState<HQBudget | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isCentralAdmin()) {
      navigate('/home');
      return;
    }
    // Branch central admin: redirect to their own branch budget page
    if (!isHQAdmin() && user?.branchId) {
      navigate(`/branches/${user.branchId}/budget`);
      return;
    }
    fetchBudgetData();
  }, []);

  const fetchBudgetData = async () => {
    try {
      const data = await budgetService.getMainBudget();
      setSummary(data.summary);
      setBranchBudgets(data.branchBudgets || []);
      setHqBudget(data.hqBudget || null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load budget data');
    } finally {
      setLoading(false);
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return 'from-red-500 to-red-600';
    if (percentage >= 75) return 'from-amber-500 to-orange-500';
    return 'from-emerald-500 to-teal-500';
  };

  const getProgressBg = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-50 border-red-200 text-red-700';
    if (percentage >= 75) return 'bg-amber-50 border-amber-200 text-amber-700';
    return 'bg-emerald-50 border-emerald-200 text-emerald-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading budget data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Budget Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {branchBudgets.length} branch{branchBudgets.length !== 1 ? 'es' : ''} · Organization-wide budget tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/hq-budget')}
            className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-all hover:shadow-lg"
          >
            <Settings className="w-4 h-4" /> Configure HQ Budget
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-slate-500">Total Allocated</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900">₹{summary.totalAllocated.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">across all branches</p>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-red-600 rounded-xl flex items-center justify-center shadow-md">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-slate-500">Total Used</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900">₹{summary.totalUsed.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">spent so far</p>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-md">
                <IndianRupee className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-slate-500">Available</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900">₹{summary.totalAvailable.toLocaleString('en-IN')}</p>
            <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">remaining balance</p>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 bg-gradient-to-br ${getProgressColor(summary.utilizationPercentage)} rounded-xl flex items-center justify-center shadow-md`}>
                <PieChart className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-slate-500">Utilization</span>
            </div>
            <p className="text-2xl font-extrabold text-slate-900">{summary.utilizationPercentage}%</p>
            <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full bg-gradient-to-r ${getProgressColor(summary.utilizationPercentage)} transition-all duration-700`}
                style={{ width: `${Math.min(summary.utilizationPercentage, 100)}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* Branch Budgets */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center">
              <Building2 className="w-[18px] h-[18px] text-violet-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Branch-wise Budget Allocation</h2>
              <p className="text-xs text-slate-400">{(hqBudget ? 1 : 0) + branchBudgets.length} {(hqBudget ? 1 : 0) + branchBudgets.length !== 1 ? 'entries' : 'entry'} with active budgets</p>
            </div>
          </div>
        </div>

        {!hqBudget && branchBudgets.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">No Budgets Allocated</h3>
            <p className="text-slate-500 text-sm mb-4">Allocate budgets to branches to start tracking</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {/* HQ Budget Row */}
            {hqBudget && (() => {
              const utilization = hqBudget.allocatedAmount > 0
                ? Math.round((hqBudget.usedAmount / hqBudget.allocatedAmount) * 100)
                : 0;
              return (
                <div className="px-6 py-4 hover:bg-slate-50 transition-colors bg-amber-50/30">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 truncate">Headquarters</p>
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">HQ</span>
                      </div>
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[200px]">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${getProgressColor(utilization)} transition-all duration-700`}
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getProgressBg(utilization)}`}>
                          {utilization}%
                        </span>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-6 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Allocated</p>
                        <p className="text-sm font-bold text-slate-900">₹{hqBudget.allocatedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Used</p>
                        <p className="text-sm font-bold text-rose-600">₹{hqBudget.usedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Available</p>
                        <p className="text-sm font-bold text-emerald-600">₹{hqBudget.availableAmount.toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                    <div className="sm:hidden text-right flex-shrink-0">
                      <p className="text-sm font-bold text-slate-900">₹{hqBudget.allocatedAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-emerald-600">₹{hqBudget.availableAmount.toLocaleString('en-IN')} left</p>
                    </div>
                    <button
                      onClick={() => navigate('/hq-budget')}
                      className="flex-shrink-0 flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
                    >
                      Manage <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Branch Budget Rows */}
            {branchBudgets.map((budget) => {
              const utilization = budget.allocatedAmount > 0
                ? Math.round((budget.usedAmount / budget.allocatedAmount) * 100)
                : 0;

              return (
                <div key={budget._id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    {/* Branch Info */}
                    <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {budget.branchId ? budget.branchId.branchName : 'Unassigned Branch'}
                        </p>
                        {budget.branchId && (
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                            {budget.branchId.branchCode}
                          </span>
                        )}
                      </div>
                      {/* Progress bar */}
                      <div className="flex items-center gap-3 mt-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[200px]">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${getProgressColor(utilization)} transition-all duration-700`}
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getProgressBg(utilization)}`}>
                          {utilization}%
                        </span>
                      </div>
                    </div>

                    {/* Budget figures */}
                    <div className="hidden sm:flex items-center gap-6 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Allocated</p>
                        <p className="text-sm font-bold text-slate-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Used</p>
                        <p className="text-sm font-bold text-rose-600">₹{budget.usedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase">Available</p>
                        <p className="text-sm font-bold text-emerald-600">₹{budget.availableAmount.toLocaleString('en-IN')}</p>
                      </div>
                    </div>

                    {/* Mobile budget */}
                    <div className="sm:hidden text-right flex-shrink-0">
                      <p className="text-sm font-bold text-slate-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-emerald-600">₹{budget.availableAmount.toLocaleString('en-IN')} left</p>
                    </div>

                    {/* Manage button */}
                    {budget.branchId && (
                      <button
                        onClick={() => navigate(`/branches/${budget.branchId!._id}/budget?from=/budget-overview`)}
                        className="flex-shrink-0 flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
                      >
                        Manage <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer summary */}
        {((hqBudget ? 1 : 0) + branchBudgets.length) > 0 && summary && (
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-600">{(hqBudget ? 1 : 0) + branchBudgets.length}</span> entries tracked
            </p>
            <p className="text-xs text-slate-500">
              Total: <span className="font-bold text-slate-900">₹{summary.totalAllocated.toLocaleString('en-IN')}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
