import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import Header from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { budgetService } from '@/services/budgetService';
import { useNotification } from '@/hooks/useNotification';

export default function ManageBranchBudgetPage() {
  const { notify, NotificationBanner } = useNotification();
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('from') || '/branches';
  const { isMainAdmin } = useAuthStore();
  const [branch, setBranch] = useState<any>(null);
  const [budget, setBudget] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    allocatedAmount: '',
    period: 'monthly',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    if (!isMainAdmin()) {
      navigate('/home');
      return;
    }
    fetchBranchAndBudget();
  }, [id]);

  const fetchBranchAndBudget = async () => {
    try {
      const budgetRes = await budgetService.getBranchBudget(id!);
      if (budgetRes.budget) {
        setBudget(budgetRes.budget);
        setFormData({
          allocatedAmount: budgetRes.budget.allocatedAmount.toString(),
          period: budgetRes.budget.period,
          startDate: budgetRes.budget.startDate.split('T')[0],
          endDate: budgetRes.budget.endDate.split('T')[0]
        });
        setBranch(budgetRes.budget.branchId);
      }
    } catch (err) {
      console.error('Error fetching budget:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (budget) {
        await budgetService.updateBranchBudget(id!, {
          allocatedAmount: Number(formData.allocatedAmount),
          period: formData.period,
          startDate: formData.startDate,
          endDate: formData.endDate
        });
        notify.success('Budget updated successfully!');
      } else {
        await budgetService.createBudget({
          branchId: id!,
          allocatedAmount: Number(formData.allocatedAmount),
          period: formData.period,
          startDate: formData.startDate,
          endDate: formData.endDate
        });
        notify.success('Budget created successfully!');
      }
      navigate(returnTo);
    } catch (err: any) {
      notify.error(err.response?.data?.error || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {NotificationBanner}
      <Header />
      <div className="max-w-3xl mx-auto px-4 py-6">
        <button
          onClick={() => navigate(returnTo)}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {budget ? 'Update' : 'Set'} Budget
          </h1>
          {branch && (
            <p className="text-gray-600 mb-6">
              {branch.branchName} ({branch.branchCode})
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Allocated Amount (₹)
              </label>
              <input
                type="number"
                value={formData.allocatedAmount}
                onChange={(e) => setFormData({ ...formData, allocatedAmount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
                required
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Period
              </label>
              <select
                value={formData.period}
                onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => navigate(returnTo)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold py-2 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                {saving ? 'Saving...' : budget ? 'Update Budget' : 'Create Budget'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
