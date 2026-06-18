import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Plus, Building2, Users, Wallet, Trash2, MapPin, Mail } from 'lucide-react';

interface Branch {
  _id: string;
  branchName: string;
  branchCode: string;
  gstin?: string;
  gstStateCode?: string;
  gstTradeName?: string;
  contactDetails: { email: string; phone: string; primaryContact?: string };
  addresses: { billing: { city: string; state: string } };
  billToAddress?: { addressLine1?: string; city: string; state: string; pincode?: string };
  shipToAddress?: { addressLine1?: string; city: string; state: string; pincode?: string };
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
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading branches...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Branch Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{branches.length} branches · Manage your branches and users</p>
        </div>
        <button
          onClick={() => navigate('/branches/create')}
          className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
        >
          <Plus className="w-4 h-4" />
          Create Branch
        </button>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Branches Grid */}
      {branches.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">No Branches Yet</h3>
          <p className="text-slate-500 text-sm mb-6">Create your first branch to get started</p>
          <button
            onClick={() => navigate('/branches/create')}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
          >
            <Plus className="w-4 h-4" />
            Create Branch
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {branches.map((branch) => (
            <div
              key={branch._id}
              className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group"
            >
              {/* Top accent */}
              <div className="h-1 w-full bg-gradient-to-r from-cyan-500 to-purple-600" />

              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{branch.branchName}</h3>
                      <p className="text-xs text-slate-400">{branch.branchCode}</p>
                    </div>
                  </div>
                  {branch.isActive ? (
                    <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Active</span>
                  ) : (
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full">Inactive</span>
                  )}
                </div>

                {/* GST Section */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-amber-700">GST Number</span>
                    <span className="text-sm font-bold font-mono text-slate-900">{(branch as any).gstin || (branch as any).GSTIN || (branch as any).gstNumber || 'Not Set'}</span>
                  </div>
                  {((branch as any).gstStateCode || (branch as any).gstin) && (
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] text-amber-600">State Code</span>
                      <span className="text-[11px] font-semibold text-slate-700">{(branch as any).gstStateCode || ((branch as any).gstin ? (branch as any).gstin.substring(0, 2) : '—')}</span>
                    </div>
                  )}
                  {(branch as any).gstTradeName && (
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[11px] text-amber-600">Trade Name</span>
                      <span className="text-[11px] font-semibold text-slate-700 truncate ml-2">{(branch as any).gstTradeName}</span>
                    </div>
                  )}
                </div>

                {/* Contact Details */}
                <div className="space-y-1.5 text-xs mb-4">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{branch.contactDetails.email}</span>
                  </div>
                  {branch.contactDetails.phone && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <span className="w-3.5 h-3.5 flex items-center justify-center text-slate-400 flex-shrink-0 text-[10px]">📞</span>
                      <span>{branch.contactDetails.phone}</span>
                    </div>
                  )}
                  {branch.contactDetails.primaryContact && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Users className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{branch.contactDetails.primaryContact}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>
                      {branch.billToAddress?.city || branch.addresses?.billing?.city || '—'},
                      {' '}{branch.billToAddress?.state || branch.addresses?.billing?.state || '—'}
                      {branch.billToAddress?.pincode && ` — ${branch.billToAddress.pincode}`}
                    </span>
                  </div>
                </div>



                {/* Ship-to Address */}
                {branch.shipToAddress?.addressLine1 && (
                  <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 mb-4">
                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1">Ship-to Address</p>
                    <p className="text-[11px] text-slate-700">{branch.shipToAddress.addressLine1}</p>
                    <p className="text-[11px] text-slate-500">
                      {branch.shipToAddress.city}, {branch.shipToAddress.state}
                      {branch.shipToAddress.pincode && ` — ${branch.shipToAddress.pincode}`}
                    </p>
                  </div>
                )}

                {/* Created date */}
                <p className="text-[10px] text-slate-400 mb-3">
                  Created {new Date(branch.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate(`/branches/${branch._id}/budget`); }}
                    className="flex-1 text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Budget
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate(`/branches/${branch._id}/users`); }}
                    className="flex-1 text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Users
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteBranch(branch._id, branch.branchName); }}
                    className="flex-1 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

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
