import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet, AlertTriangle, TrendingUp, Calendar, DollarSign,
  Activity, ArrowUpRight, ArrowDownRight, Save, IndianRupee,
  PieChart, AlertCircle, Building2, Lock
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import { useNotification } from '@/hooks/useNotification';

interface Budget {
  _id: string;
  allocatedAmount: number;
  usedAmount: number;
  availableAmount: number;
  period: string;
  startDate: string;
  endDate: string;
  branchId: { _id: string; branchName: string; branchCode: string } | null;
}

export default function BranchCentralAdminBudgetPage() {
  const navigate = useNavigate();
  const { isCentralAdmin, isHQAdmin, user } = useAuthStore();
  const { notify, NotificationBanner } = useNotification();

  const [budget, setBudget] = useState<Budget | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    allocatedAmount: '',
    period: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });
  const [customDates, setCustomDates] = useState(false);

  useEffect(() => {
    // Only branch central admins (central_admin WITH a branchId) land here
    if (!isCentralAdmin() || isHQAdmin()) {
      navigate('/home');
      return;
    }
    fetchBudget();
  }, []);

  const fetchBudget = async () => {
    try {
      const branchId = (user?.branchId as any)?._id || user?.branchId;
      if (!branchId) return;
      const res = await budgetService.getBranchBudget(branchId);
      if (res.budget) {
        setBudget(res.budget);
        setFormData({
          allocatedAmount: res.budget.allocatedAmount.toString(),
          period: res.budget.period,
          startDate: res.budget.startDate.split('T')[0],
          endDate: res.budget.endDate.split('T')[0],
        });
      }
    } catch (err) {
      console.error('Failed to load budget:', err);
    } finally {
      setLoading(false);
    }
  };

  const setDatesForPeriod = (period: string) => {
    const today = new Date();
    const start = today.toISOString().split('T')[0];
    let end = '';
    if (period === 'monthly') end = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    else if (period === 'quarterly') end = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    else if (period === 'yearly') end = new Date(today.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    if (period !== 'custom') {
      setFormData(prev => ({ ...prev, period, startDate: start, endDate: end }));
      setCustomDates(false);
    } else {
      setFormData(prev => ({ ...prev, period: 'custom' }));
      setCustomDates(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const branchId = (user?.branchId as any)?._id || user?.branchId;
      if (budget) {
        await budgetService.updateBranchBudget(branchId, {
          allocatedAmount: Number(formData.allocatedAmount),
          period: formData.period,
          startDate: formData.startDate,
          endDate: formData.endDate,
        });
        notify.success('Budget updated successfully!');
      } else {
        await budgetService.createBudget({
          branchId,
          allocatedAmount: Number(formData.allocatedAmount),
          period: formData.period,
          startDate: formData.startDate,
          endDate: formData.endDate,
        });
        notify.success('Budget created successfully!');
      }
      fetchBudget();
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const getProgressColor = (pct: number) =>
    pct >= 90 ? 'bg-red-500' : pct >= 75 ? 'bg-amber-500' : 'bg-emerald-500';
  const getProgressGradient = (pct: number) =>
    pct >= 90 ? 'from-red-500 to-red-600' : pct >= 75 ? 'from-amber-500 to-orange-500' : 'from-emerald-500 to-teal-500';
  const getProgressBg = (pct: number) =>
    pct >= 90 ? 'bg-red-50 text-red-700' : pct >= 75 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700';

  const utilization = budget && budget.allocatedAmount > 0
    ? Number(((budget.usedAmount / budget.allocatedAmount) * 100).toFixed(1))
    : 0;
  const daysRemaining = budget
    ? Math.max(0, Math.ceil((new Date(budget.endDate).getTime() - Date.now()) / 86400000))
    : 0;

  const branchName = (budget?.branchId as any)?.branchName || user?.branchName || 'Your Branch';
  const branchCode = (budget?.branchId as any)?.branchCode || '';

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

  return (
    <div className="space-y-5">
      {NotificationBanner}

      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Branch Budget</h1>
          <p className="text-sm text-slate-500 mt-0.5 flex items-center gap-2">
            <span className="inline-flex items-center bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
              {branchCode}
            </span>
            {branchName}
          </p>
        </div>
        {/* Read-only notice */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-xl">
          <Lock className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
          <span className="text-xs font-medium text-amber-700">Your branch only</span>
        </div>
      </div>

      {/* ── Alert banners ── */}
      {budget && utilization >= 90 && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-800">Critical Budget Alert</p>
            <p className="text-xs text-red-600 mt-0.5">{utilization}% utilized — immediate action required.</p>
          </div>
        </div>
      )}
      {budget && utilization >= 75 && utilization < 90 && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Budget Warning</p>
            <p className="text-xs text-amber-600 mt-0.5">{utilization}% utilized — monitor spending closely.</p>
          </div>
        </div>
      )}

      {/* ── KPI Cards (only when budget exists) ── */}
      {budget && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Allocated', value: `₹${budget.allocatedAmount.toLocaleString('en-IN')}`, icon: Wallet, from: 'from-sky-500', to: 'to-blue-600' },
            { label: `${utilization}% used`, value: `₹${budget.usedAmount.toLocaleString('en-IN')}`, icon: TrendingUp, from: 'from-rose-500', to: 'to-red-600', sub: <ArrowUpRight className="w-3 h-3 text-red-500" /> },
            { label: `${(100 - utilization).toFixed(1)}% left`, value: `₹${budget.availableAmount.toLocaleString('en-IN')}`, icon: DollarSign, from: 'from-emerald-500', to: 'to-teal-600', sub: <ArrowDownRight className="w-3 h-3 text-emerald-500" /> },
            { label: 'Days Remaining', value: daysRemaining.toString(), icon: Calendar, from: 'from-violet-500', to: 'to-purple-600' },
          ].map((card, i) => (
            <div key={i} className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-9 h-9 bg-gradient-to-br ${card.from} ${card.to} rounded-xl flex items-center justify-center shadow-sm`}>
                  <card.icon className="w-4 h-4 text-white" />
                </div>
              </div>
              <p className="text-xl font-bold text-slate-900">{card.value}</p>
              <div className="flex items-center gap-1 mt-0.5">
                {card.sub}
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">{card.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Main content: stats + form side by side ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Left: Utilization + Period (only when budget exists) */}
        {budget && (
          <div className="lg:col-span-1 space-y-4">
            {/* Utilization gauge */}
            <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center">
                  <PieChart className="w-[18px] h-[18px] text-violet-500" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Utilization</h3>
                  <p className="text-xs text-slate-400">Live budget usage</p>
                </div>
              </div>
              <div className="text-center mb-4">
                <div className="relative w-28 h-28 mx-auto">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none" stroke="#f1f5f9" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke={utilization >= 90 ? '#ef4444' : utilization >= 75 ? '#f59e0b' : '#10b981'}
                      strokeWidth="3"
                      strokeDasharray={`${Math.min(utilization, 100)}, 100`}
                      strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-2xl font-extrabold text-slate-900">{utilization}%</p>
                    <p className="text-[10px] text-slate-500">utilized</p>
                  </div>
                </div>
              </div>
              {/* Progress bar */}
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden mb-3">
                <div className={`h-2 rounded-full transition-all duration-500 ${getProgressColor(utilization)}`}
                  style={{ width: `${Math.min(utilization, 100)}%` }} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2.5 bg-sky-50 rounded-xl">
                  <span className="text-xs text-sky-700">Allocated</span>
                  <span className="text-sm font-bold text-sky-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-rose-50 rounded-xl">
                  <span className="text-xs text-rose-700">Used</span>
                  <span className="text-sm font-bold text-rose-900">₹{budget.usedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-2.5 bg-emerald-50 rounded-xl">
                  <span className="text-xs text-emerald-700">Available</span>
                  <span className="text-sm font-bold text-emerald-900">₹{budget.availableAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Period details */}
            <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5">
              <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" /> Period Details
              </h3>
              <div className="space-y-3">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Budget Period</p>
                  <p className="text-sm font-medium text-slate-900 bg-slate-50 px-3 py-2 rounded-lg capitalize">{budget.period}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Start Date</p>
                  <p className="text-sm text-slate-900">{new Date(budget.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">End Date</p>
                  <p className="text-sm text-slate-900">{new Date(budget.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">Time Remaining</p>
                  <p className="text-lg font-bold text-slate-900">{daysRemaining} days</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right (or full-width when no budget): Edit form */}
        <div className={budget ? 'lg:col-span-2' : 'lg:col-span-3'}>

          {/* Branch info card */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 mb-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{branchName}</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  {branchCode && (
                    <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{branchCode}</span>
                  )}
                  <span className="text-xs font-bold bg-cyan-100 text-cyan-700 border border-cyan-200 px-2 py-0.5 rounded">Branch</span>
                </div>
              </div>
            </div>
          </div>

          {/* Budget form */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                <Wallet className="w-[18px] h-[18px] text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {budget ? 'Update Budget Allocation' : 'Set Up Branch Budget'}
                </h3>
                <p className="text-xs text-slate-400">
                  {budget ? 'Modify your branch budget settings' : 'Configure a new budget for your branch'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Amount */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                  Allocated Amount (₹) <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="number"
                    value={formData.allocatedAmount}
                    onChange={e => setFormData({ ...formData, allocatedAmount: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors"
                    required min="0" step="0.01" placeholder="Enter amount"
                  />
                </div>
                {budget && budget.usedAmount > 0 && (
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    Minimum: ₹{budget.usedAmount.toLocaleString('en-IN')} (already used)
                  </p>
                )}
              </div>

              {/* Period selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                  Budget Period
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: 'monthly', label: 'Monthly', icon: '📅' },
                    { value: 'quarterly', label: 'Quarterly', icon: '📊' },
                    { value: 'yearly', label: 'Yearly', icon: '📆' },
                    { value: 'custom', label: 'Custom', icon: '✏️' },
                  ].map(opt => (
                    <button
                      key={opt.value} type="button"
                      onClick={() => setDatesForPeriod(opt.value)}
                      className={`flex items-center justify-center gap-1.5 py-3 rounded-xl text-sm font-semibold border-2 transition-all ${
                        (customDates ? 'custom' : formData.period) === opt.value
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span>{opt.icon}</span> {opt.label}
                    </button>
                  ))}
                </div>
                {!customDates && formData.period !== 'custom' && (
                  <p className="text-[11px] text-slate-400 mt-2">
                    Auto-set: {new Date(formData.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} → {new Date(formData.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>

              {/* Date range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    <Calendar className="w-3 h-3 inline mr-1" /> Start Date <span className="text-red-400">*</span>
                  </label>
                  <input type="date" value={formData.startDate}
                    onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                    disabled={!customDates}
                    className={`w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!customDates ? 'bg-slate-50 text-slate-500' : ''}`}
                    required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    <Calendar className="w-3 h-3 inline mr-1" /> End Date <span className="text-red-400">*</span>
                  </label>
                  <input type="date" value={formData.endDate}
                    onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                    disabled={!customDates}
                    className={`w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!customDates ? 'bg-slate-50 text-slate-500' : ''}`}
                    required />
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <button
                  type="submit" disabled={saving}
                  className="w-full bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : budget ? 'Update Budget' : 'Create Budget'}
                </button>
              </div>
            </form>
          </div>

          {/* Tips */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5 mt-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-xs font-bold text-slate-800">Budget Tips</p>
            </div>
            <ul className="space-y-2 text-[11px] text-slate-500">
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 flex-shrink-0 mt-1.5" />
                You can only manage your own branch budget — HQ and other branches are not accessible
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 flex-shrink-0 mt-1.5" />
                Budget cannot be reduced below the amount already spent
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 flex-shrink-0 mt-1.5" />
                Orders exceeding budget will require manual approval
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
