import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Building2, Wallet, IndianRupee, Calendar, PieChart, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import { useNotification } from '@/hooks/useNotification';

export default function ManageHQBudgetPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const [budget, setBudget] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    allocatedAmount: '',
    period: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
  const [customDates, setCustomDates] = useState(false);

  useEffect(() => {
    if (!isMainAdmin()) { navigate('/home'); return; }
    fetchHQBudget();
  }, []);

  const fetchHQBudget = async () => {
    try {
      const res = await budgetService.getHQBudget();
      if (res.budget) {
        setBudget(res.budget);
        setFormData({
          allocatedAmount: res.budget.allocatedAmount.toString(),
          period: res.budget.period,
          startDate: res.budget.startDate.split('T')[0],
          endDate: res.budget.endDate.split('T')[0]
        });
      }
    } catch (err) {
      console.error('Error fetching HQ budget:', err);
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await budgetService.allocateHQBudget({
        allocatedAmount: Number(formData.allocatedAmount),
        period: formData.period,
        startDate: formData.startDate,
        endDate: formData.endDate
      });
      notify.success(budget ? 'HQ budget updated successfully!' : 'HQ budget created successfully!');
      setTimeout(() => navigate('/budget-overview'), 1000);
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to save budget');
    } finally { setSaving(false); }
  };

  const utilization = budget && budget.allocatedAmount > 0
    ? Math.round((budget.usedAmount / budget.allocatedAmount) * 100) : 0;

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

  const getProgressColor = (pct: number) => {
    if (pct >= 90) return 'from-red-500 to-red-600';
    if (pct >= 75) return 'from-amber-500 to-orange-500';
    return 'from-emerald-500 to-teal-500';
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
      {NotificationBanner}

      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/budget-overview')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{budget ? 'Manage' : 'Set'} HQ Budget</h1>
          <p className="text-sm text-slate-500 mt-0.5">Configure budget for headquarters and its users</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column — Form */}
        <div className="lg:col-span-2 space-y-5">

          {/* HQ Info Card */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-md">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Headquarters</h2>
                <span className="text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">HQ</span>
              </div>
            </div>
          </div>

          {/* Budget Form */}
          <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                <Wallet className="w-[18px] h-[18px] text-emerald-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Budget Configuration</h3>
                <p className="text-xs text-slate-400">{budget ? 'Modify existing allocation' : 'Set up a new budget'}</p>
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
                    onChange={(e) => setFormData({ ...formData, allocatedAmount: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors"
                    required min="0" step="0.01" placeholder="Enter amount"
                  />
                </div>
              </div>

              {/* Period */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">Budget Period</label>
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
                      className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border-2 transition-all ${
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

              {/* Date Range */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    <Calendar className="w-3 h-3 inline mr-1" /> Start Date <span className="text-red-400">*</span>
                  </label>
                  <input type="date" value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    disabled={!customDates}
                    className={`w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!customDates ? 'bg-slate-50 text-slate-500' : ''}`}
                    required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    <Calendar className="w-3 h-3 inline mr-1" /> End Date <span className="text-red-400">*</span>
                  </label>
                  <input type="date" value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    disabled={!customDates}
                    className={`w-full border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-0 focus:border-primary transition-colors ${!customDates ? 'bg-slate-50 text-slate-500' : ''}`}
                    required />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => navigate('/budget-overview')}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl transition-colors text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : budget ? 'Update Budget' : 'Create Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column — Stats Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          {budget && (
            <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center">
                  <PieChart className="w-[18px] h-[18px] text-violet-500" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Current Status</h3>
                  <p className="text-xs text-slate-400">Live budget usage</p>
                </div>
              </div>

              <div className="text-center mb-4">
                <div className="relative w-32 h-32 mx-auto">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none" stroke="#f1f5f9" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke={utilization >= 90 ? '#ef4444' : utilization >= 75 ? '#f59e0b' : '#10b981'}
                      strokeWidth="3"
                      strokeDasharray={`${utilization}, 100`}
                      strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-2xl font-extrabold text-slate-900">{utilization}%</p>
                    <p className="text-[10px] text-slate-500">utilized</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-sky-50 rounded-xl">
                  <span className="text-xs text-sky-700">Allocated</span>
                  <span className="text-sm font-bold text-sky-900">₹{budget.allocatedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-rose-50 rounded-xl">
                  <span className="text-xs text-rose-700">Used</span>
                  <span className="text-sm font-bold text-rose-900">₹{budget.usedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl">
                  <span className="text-xs text-emerald-700">Available</span>
                  <span className="text-sm font-bold text-emerald-900">₹{(budget.allocatedAmount - budget.usedAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Period</span>
                  <span className="font-semibold text-slate-700 capitalize">{budget.period}</span>
                </div>
                <div className="flex items-center justify-between text-xs mt-1.5">
                  <span className="text-slate-500">Start</span>
                  <span className="font-semibold text-slate-700">{new Date(budget.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="flex items-center justify-between text-xs mt-1.5">
                  <span className="text-slate-500">End</span>
                  <span className="font-semibold text-slate-700">{new Date(budget.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-xs font-bold text-slate-800">Budget Tips</p>
            </div>
            <ul className="space-y-2 text-[11px] text-slate-500">
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 flex-shrink-0 mt-1.5" />
                HQ budget covers all central and branch admins at headquarters
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1 h-1 rounded-full bg-slate-400 flex-shrink-0 mt-1.5" />
                Orders placed by HQ users will deduct from this budget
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
