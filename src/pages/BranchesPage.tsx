import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import Header from '@/components/Header';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Plus, Building2, Users, Wallet, Trash2 } from 'lucide-react';

interface Branch {
  _id: string;
  branchName: string;
  branchCode: string;
  gstin?: string;
  gstStateCode?: string;
  contactDetails: { email: string; phone: string };
  addresses: { billing: { city: string; state: string } };
  billToAddress?: { city: string; state: string };
  isActive: boolean;
  createdAt: string;
}

export default function BranchesPage() {
  const navigate = useNavigate();
  const { user, isMainAdmin } = useAuthStore();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    branchId: string;
    branchName: string;
  }>({ isOpen: false, branchId: '', branchName: '' });

  useEffect(() => {
    if (!isMainAdmin()) {
      navigate('/home');
      return;
    }
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      // For admin users without customerId, pass empty string to use direct /branches endpoint
      const customerId = user?.customerId || '';
      const data = await branchService.getBranches(customerId);
      setBranches(data.branches || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBranch = async (branchId: string, branchName: string) => {
    setDeleteDialog({ isOpen: true, branchId, branchName });
  };

  const confirmDelete = async () => {
    try {
      await branchService.deleteBranch(deleteDialog.branchId);
      setBranches(branches.filter(branch => branch._id !== deleteDialog.branchId));
      setDeleteDialog({ isOpen: false, branchId: '', branchName: '' });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete branch');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-500">Loading branches...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Branch Management</h1>
            <p className="text-gray-600 mt-1">Manage your branches and branch users</p>
          </div>
          <button
            onClick={() => navigate('/branches/create')}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Branch
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Branches Grid */}
        {branches.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">
              <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Branches Yet</h3>
              <p className="text-gray-600 mb-4">Create your first branch to get started</p>
              <button
                onClick={() => navigate('/branches/create')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 inline-flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Create Branch
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {branches.map((branch) => (
                <div
                  key={branch._id}
                  className="bg-white border border-gray-200 rounded-lg p-6 hover:border-gray-300 hover:shadow-md transition-all duration-200 cursor-pointer"
                  onClick={() => navigate(`/branches/${branch._id}`)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{branch.branchName}</h3>
                        <p className="text-sm text-gray-500">{branch.branchCode}</p>
                      </div>
                    </div>
                    {branch.isActive ? (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-medium">Active</span>
                    ) : (
                      <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded font-medium">Inactive</span>
                    )}
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Users className="w-4 h-4" />
                      <span>{branch.contactDetails.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Building2 className="w-4 h-4" />
                      <span>
                        {branch.billToAddress?.city || branch.addresses?.billing?.city || '—'},
                        {' '}{branch.billToAddress?.state || branch.addresses?.billing?.state || '—'}
                      </span>
                    </div>
                    {branch.gstin && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          GSTIN: {branch.gstin}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200 flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/branches/${branch._id}/budget`);
                      }}
                      className="flex-1 text-sm text-blue-600 hover:bg-blue-50 py-2 rounded flex items-center justify-center gap-1"
                    >
                      <Wallet className="w-4 h-4" />
                      Budget
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/branches/${branch._id}/users`);
                      }}
                      className="flex-1 text-sm text-blue-600 hover:bg-blue-50 py-2 rounded flex items-center justify-center gap-1"
                    >
                      <Users className="w-4 h-4" />
                      Users
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteBranch(branch._id, branch.branchName);
                      }}
                      className="flex-1 text-sm text-red-600 hover:bg-red-50 py-2 rounded flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, branchId: '', branchName: '' })}
        onConfirm={confirmDelete}
        title="Delete Branch"
        message={`Are you sure you want to delete branch "${deleteDialog.branchName}"? This action cannot be undone and will deactivate all branch users.`}
        confirmText="Delete Branch"
        type="danger"
      />
    </div>
  );
}
