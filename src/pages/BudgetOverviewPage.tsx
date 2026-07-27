import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import {
  Wallet, TrendingUp, AlertCircle, Building2, IndianRupee,
  PieChart, ArrowRight, Settings, Save, Calendar, ChevronDown, ChevronUp
} from 'lucide-react';
import { useNotification } from '@/hooks/useNotification';

interface BudgetSummary {
  totalAllocated: number;
  totalUsed: number;
  totalAvailable: number;
  utilizationPercentage: number;
}

interface BranchBudget {
  _id: string;
  branchId: { _id: string; branchName: string; branchCode: string } | null;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
  period?: string;
  startDate?: string;
  endDate?: string;
}

interface HQBudget {
  _id: string;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
  period?: string;
  startDate?: string;
  endDate?: string;
}

export default function BudgetOverviewPage() {
  const navigate = useNavigate();
  const { isHQAdmin, isCentralAdmin, user } = useAuthStore();
  const { notify, NotificationBanner } = useNotification();

  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [branchBudgets, setBranchBudgets] = useState<BranchBudget[]>([]);
  const [hqBudget, setHqBudget] = useState<HQBudget | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // HQ inline edit form state
  const [hqFormOpen, setHqFormOpen] = useState(false);
  const [hqSaving, setHqSaving] = useState(false);
  const [hqCustomDates, setHqCustomDates] = useState(false);
  const [hqForm, setHqForm] = useState({
    allocatedAmount: '',
    period: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  useEffect(() => {
    if (!isCentralAdmin()) { navigate('/home'); return; }
    if (!isHQAdmin() && user?.branchId) { navigate('/branch-central-budget'); return; }
    fetchBudgetData();
  }, []);

  const fetchBudgetData = async () => {
    try {
      const data = await budgetService.getMainBudget();
      setSummary(data.summary);
      setBranchBudgets(data.branchBudgets || []);
      setHqBudget(data.hqBudget || null);
      if (data.hqBudget) {
        setHqForm({
          allocatedAmount: data.hqBudget.allocatedAmount.toString(),
          period: data.hqBudget.period || 'monthly',
          startDate: data.hqBudget.startDate?.split('T')[0] || new Date().toISOString().split('T')[0],
          endDate: data.hqBudget.endDate?.split('T')[0] || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load budget data');
    } finally {
      setLoading(false);
    }
  };

  const setHqDatesForPeriod = (period: string) => {
    const today = new Date();
    const start = today.toISOString().split('T')[0];
    let end = '';
    if (period === 'monthly') end = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    else if (period === 'quarterly') end = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    else if (period === 'yearly') end = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    if (period !== 'custom') {
      setHqForm(prev => ({ ...prev, period, startDate: start, endDate: end }));
      setHqCustomDates(false);
    } else {
      setHqForm(prev => ({ ...prev, period: 'custom' }));
      setHqCustomDates(true);
    }
  };

  const handleHqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHqSaving(true);
    try {
      await budgetService.allocateHQBudget({
        allocatedAmount: Number(hqForm.allocatedAmount),
        period: hqForm.period,
        startDate: hqForm.startDate,
        endDate: hqForm.endDate,
      });
      notify.success(hqBudget ? 'HQ budget updated!' : 'HQ budget created!');
      setHqFormOpen(false);
      fetchBudgetData();
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to save HQ budget');
    } finally {
      setHqSaving(false);
    }
  };

  const pct = (used: number, allocated: number) =>
    allocated > 0 ? Math.round((used / allocated) * 100) : 0;

  const gradientColor = (p: number) =>
    p >= 90 ? 'from-red-500 to-red-600' : p >= 75 ? 'from-amber-500 to-orange-500' : 'from-emerald-500 to-teal-500';

  const badgeColor = (p: number) =>
    p >= 90 ? 'bg-red-50 border-red-200 text-red-700' : p >= 75 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700';

  const solidColor = (p: number) =>
    p >= 90 ? 'bg-red-500' : p >= 75 ? 'bg-amber-500' : 'bg-emerald-500';

  const totalEntries = (hqBudget ? 1 : 0) + branchBudgets.length;
  const overallPct = summary ? Number(summary.utilizationPercentage) : 0;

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
      {NotificationBanner}

      {/* ── SECTION 1: HEADER ── */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Left: title + meta */}
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Budget Overview</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {branchBudgets.length} branch{branchBudgets.length !== 1 ? 'es' : ''} · Organisation-wide budget tracking
            </p>
            {/* Org-wide utilization bar */}
            {summary && (
              <div className="mt-3 flex items-center gap-3">
                <div className="w-48 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${gradientColor(overallPct)} transition-all duration-700`}
                    style={{ width: `${Math.min(overallPct, 100)}%` }}
                  />
                </div>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeColor(overallPct)}`}>
                  {overallPct}% utilized
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  ₹{summary.totalUsed.toLocaleString('en-IN')} of ₹{summary.totalAllocated.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          {/* Right: Configure HQ Budget button — HQ admin only */}
          {isHQAdmin() && (
            <button
              onClick={() => setHqFormOpen(v => !v)}
              className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-all hover:shadow-lg flex-shrink-0"
            >
              <Settings className="w-4 h-4" />
              {hqFormOpen ? 'Close HQ Config' : (hqBudget ? 'Edit HQ Budget' : 'Configure HQ Budget')}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      {/* ── SECTION 2: KPI CARDS ── */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Allocated',
              value: `₹${summary.totalAllocated.toLocaleString('en-IN')}`,
              sub: 'across all budgets',
              icon: Wallet,
              from: 'from-sky-500', to: 'to-blue-600',
            },
            {
              label: 'Total Used',
              value: `₹${summary.totalUsed.toLocaleString('en-IN')}`,
              sub: 'spent so far',
              icon: TrendingUp,
              from: 'from-rose-500', to: 'to-red-600',
            },
            {
              label: 'Available',
              value: `₹${summary.totalAvailable.toLocaleString('en-IN')}`,
              sub: 'remaining balance',
              icon: IndianRupee,
              from: 'from-emerald-500', to: 'to-teal-600',
            },
            {
              label: 'Utilization',
              value: `${overallPct}%`,
              sub: null,
              icon: PieChart,
              from: gradientColor(overallPct).split(' ')[0],
              to: gradientColor(overallPct).split(' ')[1],
              isUtilization: true,
            },
          ].map((card, i) => (
            <div
              key={i}
              className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 p-5"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-10 h-10 bg-gradient-to-br ${card.from} ${card.to} rounded-xl flex items-center justify-center shadow-md`}>
                  <card.icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{card.value}</p>
              {card.isUtilization ? (
                <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${card.from} ${card.to} transition-all duration-700`}
                    style={{ width: `${Math.min(overallPct, 100)}%` }}
                  />
                </div>
              ) : (
                <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider">{card.sub}</p>
              )}
            </div>
          ))}
        </div>
      )}
      {/* ── SECTION 3: INLINE HQ BUDGET FORM (HQ admin only, toggleable) ── */}
      {isHQAdmin() && hqFormOpen && (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-amber-50/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-sm">
                <Building2 className="w-[18px] h-[18px] text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {hqBudget ? 'Update HQ Budget' : 'Configure HQ Budget'}
                </h2>
                <p className="text-xs text-slate-400">Headquarters · HQ admin only</p>
              </div>
            </div>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">HQ</span>
          </div>

          <div className="p-6">
            <form onSubmit={handleHqSubmit}>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Amount */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Allocated Amount (₹) <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      value={hqForm.allocatedAmount}
                      onChange={e => setHqForm(p => ({ ...p, allocatedAmount: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors"
                      required min="0" step="0.01" placeholder="Enter amount"
                    />
                  </div>
                  {hqBudget && hqBudget.usedAmount > 0 && (
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      Min: ₹{hqBudget.usedAmount.toLocaleString('en-IN')} (already used)
                    </p>
                  )}
                </div>

                {/* Period */}
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Budget Period
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { value: 'monthly', label: 'Monthly', icon: '📅' },
                      { value: 'quarterly', label: 'Quarterly', icon: '📊' },
                      { value: 'yearly', label: 'Yearly', icon: '📆' },
                      { value: 'custom', label: 'Custom', icon: '✏️' },
                    ].map(opt => (
                      <button
                        key={opt.value} type="button"
                        onClick={() => setHqDatesForPeriod(opt.value)}
                        className={`flex flex-col items-center justify-center gap-0.5 py-2.5 rounded-xl text-[11px] font-semibold border-2 transition-all ${
                          (hqCustomDates ? 'custom' : hqForm.period) === opt.value
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-base leading-none">{opt.icon}</span>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {!hqCustomDates && hqForm.period !== 'custom' && (
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      {new Date(hqForm.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} → {new Date(hqForm.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  )}
                </div>

                {/* Dates + Save */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                        <Calendar className="w-3 h-3 inline mr-1" />Start
                      </label>
                      <input type="date" value={hqForm.startDate}
                        onChange={e => setHqForm(p => ({ ...p, startDate: e.target.value }))}
                        disabled={!hqCustomDates}
                        className={`w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!hqCustomDates ? 'bg-slate-50 text-slate-400' : ''}`}
                        required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                        <Calendar className="w-3 h-3 inline mr-1" />End
                      </label>
                      <input type="date" value={hqForm.endDate}
                        onChange={e => setHqForm(p => ({ ...p, endDate: e.target.value }))}
                        disabled={!hqCustomDates}
                        className={`w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!hqCustomDates ? 'bg-slate-50 text-slate-400' : ''}`}
                        required />
                    </div>
                  </div>
                  <button
                    type="submit" disabled={hqSaving}
                    className="w-full bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg disabled:opacity-50 text-sm"
                  >
                    <Save className="w-4 h-4" />
                    {hqSaving ? 'Saving...' : hqBudget ? 'Update HQ Budget' : 'Create HQ Budget'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SECTION 4: BUDGET ALLOCATION TABLE ── */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
        {/* table header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center">
              <Building2 className="w-[18px] h-[18px] text-violet-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Budget Allocation</h2>
              <p className="text-xs text-slate-400">
                {totalEntries} {totalEntries !== 1 ? 'entries' : 'entry'} with active budgets
              </p>
            </div>
          </div>
          {/* column labels — desktop */}
          <div className="hidden lg:flex items-center gap-8 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-24 text-right">Allocated</span>
            <span className="w-20 text-right">Used</span>
            <span className="w-20 text-right">Available</span>
            <span className="w-[60px]"></span>
          </div>
        </div>

        {!hqBudget && branchBudgets.length === 0 ? (
          <div className="p-16 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-slate-300" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">No Budgets Allocated</h3>
            <p className="text-slate-500 text-sm">Allocate budgets to branches to start tracking</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">

            {/* HQ row */}
            {hqBudget && (() => {
              const u = pct(hqBudget.usedAmount, hqBudget.allocatedAmount);
              return (
                <div className="px-6 py-4 bg-amber-50/30 hover:bg-amber-50/60 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <p className="text-sm font-bold text-slate-900">Headquarters</p>
                        <span className="text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded">HQ</span>
                        {hqBudget.period && (
                          <span className="text-[10px] font-medium text-slate-400 capitalize">{hqBudget.period}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full bg-gradient-to-r ${gradientColor(u)} transition-all duration-700`}
                            style={{ width: `${Math.min(u, 100)}%` }} />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor(u)}`}>{u}%</span>
                      </div>
                    </div>

                    <div className="hidden lg:flex items-center gap-8 flex-shrink-0">
                      <div className="w-24 text-right">
                        <p className="text-sm font-bold text-slate-900">₹{hqBudget.allocatedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="w-20 text-right">
                        <p className="text-sm font-bold text-rose-600">₹{hqBudget.usedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="w-20 text-right">
                        <p className="text-sm font-bold text-emerald-600">₹{hqBudget.availableAmount.toLocaleString('en-IN')}</p>
                      </div>
                    </div>

                    {/* mobile figures */}
                    <div className="lg:hidden text-right flex-shrink-0">
                      <p className="text-sm font-bold text-slate-900">₹{hqBudget.allocatedAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-emerald-600">₹{hqBudget.availableAmount.toLocaleString('en-IN')} left</p>
                    </div>

                    {isHQAdmin() && (
                      <button
                        onClick={() => setHqFormOpen(v => !v)}
                        className="w-[60px] flex-shrink-0 flex items-center justify-end gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
                      >
                        {hqFormOpen ? 'Close' : 'Edit'} <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Branch rows */}
            {branchBudgets.map(budget => {
              const u = pct(budget.usedAmount, budget.allocatedAmount);
              return (
                <div key={budget._id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <Building2 className="w-4 h-4 text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {budget.branchId?.branchName ?? 'Unassigned Branch'}
                        </p>
                        {budget.branchId && (
                          <span className="text-[10px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                            {budget.branchId.branchCode}
                          </span>
                        )}
                        {budget.period && (
                          <span className="text-[10px] font-medium text-slate-400 capitalize hidden sm:inline">{budget.period}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full bg-gradient-to-r ${gradientColor(u)} transition-all duration-700`}
                            style={{ width: `${Math.min(u, 100)}%` }} />
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor(u)}`}>{u}%</span>
                      </div>
                    </div>

                    <div className="hidden lg:flex items-center gap-8 flex-shrink-0">
                      <div className="w-24 text-right">
                        <p className="text-sm font-bold text-slate-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="w-20 text-right">
                        <p className="text-sm font-bold text-rose-600">₹{budget.usedAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="w-20 text-right">
                        <p className="text-sm font-bold text-emerald-600">₹{budget.availableAmount.toLocaleString('en-IN')}</p>
                      </div>
                    </div>

                    {/* mobile figures */}
                    <div className="lg:hidden text-right flex-shrink-0">
                      <p className="text-sm font-bold text-slate-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-emerald-600">₹{budget.availableAmount.toLocaleString('en-IN')} left</p>
                    </div>

                    {budget.branchId && (
                      <button
                        onClick={() => navigate(`/branches/${budget.branchId!._id}/budget?from=/budget-overview`)}
                        className="w-[60px] flex-shrink-0 flex items-center justify-end gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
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

        {/* table footer */}
        {totalEntries > 0 && summary && (
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-600">{totalEntries}</span> entries tracked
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
