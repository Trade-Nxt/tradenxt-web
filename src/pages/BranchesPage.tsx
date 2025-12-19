import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import Header from '@/components/Header';
import { Plus, Building2, Users, Wallet } from 'lucide-react';

interface Branch {
  _id: string;
  branchName: string;
  branchCode: string;
  contactDetails: {
    email: string;
    phone: string;
  };
  addresses: {
    billing: {
      city: string;
      state: string;
    };
  };
  isActive: boolean;
  createdAt: string;
}

export default function BranchesPage() {
  const navigate = useNavigate();
  const { user, isMainAdmin } = useAuthStore();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isMainAdmin()) {
      navigate('/home');
      return;
    }
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      const data = await branchService.getBranches(user?.customerId || '');
      setBranches(data.branches || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-brand-blue border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-500">Loading branches...</p>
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
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-3xl font-bold text-brand-navy">Branch Management</h1>
              <p className="text-slate-600 mt-1">Manage your branches and branch users</p>
            </div>
            <button
              onClick={() => navigate('/branches/create')}
              className="bg-brand-gold hover:bg-warning-600 text-brand-navy font-semibold h-10 px-4 rounded-lg flex items-center gap-2 transition-colors duration-150"
            >
              <Plus className="w-5 h-5" />
              Create Branch
            </button>
          </div>

          {error && (
            <div className="bg-error-50 border border-error-200 text-error-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* Branches Grid */}
          {branches.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
              <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-brand-navy mb-2">No Branches Yet</h3>
              <p className="text-slate-600 mb-4">Create your first branch to get started</p>
              <button
                onClick={() => navigate('/branches/create')}
                className="bg-brand-blue text-white px-6 h-10 rounded-lg font-semibold hover:bg-blue-700 transition-colors duration-150 inline-flex items-center gap-2"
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
                  className="bg-white border border-slate-200 rounded-lg p-6 hover:border-slate-300 hover:shadow-card transition-all duration-200 cursor-pointer"
                  onClick={() => navigate(`/branches/${branch._id}`)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-brand-blue bg-opacity-10 rounded-lg flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-brand-blue" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-brand-navy">{branch.branchName}</h3>
                        <p className="text-sm text-slate-500">{branch.branchCode}</p>
                      </div>
                    </div>
                    {branch.isActive ? (
                      <span className="text-xs bg-success-50 text-success-700 px-2 py-1 rounded font-medium">Active</span>
                    ) : (
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded font-medium">Inactive</span>
                    )}
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users className="w-4 h-4" />
                      <span>{branch.contactDetails.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Building2 className="w-4 h-4" />
                      <span>{branch.addresses.billing.city}, {branch.addresses.billing.state}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200 flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/branches/${branch._id}/budget`);
                      }}
                      className="flex-1 text-sm text-brand-blue hover:bg-blue-50 py-2 rounded transition-colors duration-150 flex items-center justify-center gap-1"
                    >
                      <Wallet className="w-4 h-4" />
                      Budget
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/branches/${branch._id}/users`);
                      }}
                      className="flex-1 text-sm text-brand-blue hover:bg-blue-50 py-2 rounded transition-colors duration-150 flex items-center justify-center gap-1"
                    >
                      <Users className="w-4 h-4" />
                      Users
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
