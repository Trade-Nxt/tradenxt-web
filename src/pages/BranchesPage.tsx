import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { Plus, Building2, Users, Wallet, Trash2, MapPin, Mail, Phone, Hash, Calendar, FileText, Truck } from 'lucide-react';

interface BranchUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface Branch {
  _id: string;
  companyName?: string;
  branchName: string;
  branchCode: string;
  gstin?: string;
  gstStateCode?: string;
  gstTradeName?: string;
  gstNumber?: string;
  gstNumbers?: { number: string; state: string }[];
  contactDetails: { email?: string; phone?: string; primaryContact?: string };
  billToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string };
  shipToAddress?: { addressLine1?: string; addressLine2?: string; city?: string; state?: string; pincode?: string };
  addresses?: { billing?: { street?: string; city?: string; state?: string; pincode?: string } };
  locations?: { _id?: string; name?: string; address?: { street?: string; city?: string; state?: string; pincode?: string }; isActive?: boolean }[];
  users?: BranchUser[];
  settings?: { paymentTerms?: string; accessModes?: string[] };
  isActive: boolean;
  createdAt: string;
}

export default function BranchesPage() {
  const navigate = useNavigate();
  const { user, isCentralAdmin } = useAuthStore();
  const isBranchCentralAdmin = !!user?.branchId;
  const isViewOnly = (branchId: string) => isBranchCentralAdmin && user?.branchId !== branchId;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; branchId: string; branchName: string }>(
    { isOpen: false, branchId: '', branchName: '' }
  );

  useEffect(() => {
    if (!isCentralAdmin()) { navigate('/home'); return; }
    fetchBranches();
  }, [user?.customerId]);

  const fetchBranches = async () => {
    try {
      const data = await branchService.getBranches(user?.customerId || '');
      const sorted = (data.branches || []).sort((a: Branch, b: Branch) => {
        if (a._id === user?.branchId) return -1;
        if (b._id === user?.branchId) return 1;
        return 0;
      });
      setBranches(sorted);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await branchService.deleteBranch(deleteDialog.branchId);
      setBranches(prev => prev.filter(b => b._id !== deleteDialog.branchId));
      setDeleteDialog({ isOpen: false, branchId: '', branchName: '' });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete branch');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 font-medium">Loading branches…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Branch Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {branches.length} {branches.length === 1 ? 'branch' : 'branches'} · Manage your branches and users
          </p>
        </div>
        {!isBranchCentralAdmin && (
          <button
            onClick={() => navigate('/branches/create')}
            className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
          >
            <Plus className="w-4 h-4" />
            Create Branch
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
      )}

      {branches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
          <div className="relative px-6 py-16 flex flex-col items-center text-center" style={{ background: 'linear-gradient(135deg, hsl(191,82%,97%) 0%, hsl(267,55%,97%) 100%)' }}>
            <div className="w-16 h-16 gradient-brand rounded-2xl flex items-center justify-center shadow-brand mx-auto mb-4">
              <Building2 className="w-8 h-8 text-white" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1">No Branches Yet</h3>
            <p className="text-slate-500 text-sm mb-6">Create your first branch to get started</p>
            {!isBranchCentralAdmin && (
              <button
                onClick={() => navigate('/branches/create')}
                className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm shadow-md hover:opacity-90 transition-all"
              >
                <Plus className="w-4 h-4" /> Create Branch
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {branches.map(branch => {
            const displayName = branch.companyName || branch.branchName;
            const gstList = branch.gstNumbers?.length
              ? branch.gstNumbers
              : branch.gstin
                ? [{ number: branch.gstin, state: branch.gstStateCode || '' }]
                : branch.gstNumber
                  ? [{ number: branch.gstNumber, state: '' }]
                  : [];
            const bill = branch.billToAddress;
            const ship = branch.shipToAddress;
            const loc = branch.locations?.[0];
            const users = branch.users || [];
            const activeUsers = users.filter(u => u.isActive !== false);

            return (
              <div
                key={branch._id}
                className={`border rounded-2xl shadow-md transition-all duration-300 overflow-hidden flex flex-col ${
                  isViewOnly(branch._id)
                    ? 'bg-slate-50 border-slate-200 opacity-90'
                    : 'bg-white border-slate-100 hover:shadow-xl hover:-translate-y-1'
                }`}
              >
                {/* Gradient top accent */}
                <div className={`h-1 w-full ${
                  isViewOnly(branch._id)
                    ? 'bg-gradient-to-r from-slate-400 to-slate-500'
                    : 'bg-gradient-to-r from-indigo-600 to-violet-600'
                }`} />

                <div className="p-5 flex flex-col flex-1">

                  {/* ── Header ── */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-md shrink-0">
                        <Building2 className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h3 className="font-extrabold text-slate-900 text-xl leading-tight">{displayName}</h3>
                        <p className="text-sm text-slate-500 font-mono mt-0.5">{branch.branchCode}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isViewOnly(branch._id) && (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">
                          View Only
                        </span>
                      )}
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                        branch.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {branch.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  {/* ── Contact ── */}
                  <div className="space-y-2 text-sm mb-4">
                    {branch.contactDetails?.primaryContact && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Users className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="font-semibold">{branch.contactDetails.primaryContact}</span>
                      </div>
                    )}
                    {branch.contactDetails?.email && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="truncate">{branch.contactDetails.email}</span>
                      </div>
                    )}
                    {branch.contactDetails?.phone && (
                      <div className="flex items-center gap-2 text-slate-700">
                        <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{branch.contactDetails.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* ── GST ── */}
                  {gstList.length > 0 && (
                    <div className="mb-3">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-1.5">GST</p>
                      <div className="space-y-1.5">
                        {gstList.map((g, i) => (
                          <div key={i} className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <Hash className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              <span className="text-sm font-mono font-semibold text-slate-800">{g.number}</span>
                            </div>
                            {g.state && (
                              <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">{g.state}</span>
                            )}
                          </div>
                        ))}
                        {branch.gstTradeName && (
                          <p className="text-xs text-slate-600 pl-5">Trade: {branch.gstTradeName}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Addresses ── */}
                  {(bill?.addressLine1 || bill?.city || ship?.addressLine1 || ship?.city) && (
                    <div className="mb-3">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Addresses</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(bill?.addressLine1 || bill?.city) && (
                          <div>
                            <div className="flex items-center gap-1 mb-1">
                              <FileText className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span className="text-xs font-semibold text-slate-600">Bill To</span>
                            </div>
                            <div className="text-xs text-slate-700 leading-relaxed pl-4">
                              {bill?.addressLine1 && <div>{bill.addressLine1}</div>}
                              {bill?.addressLine2 && <div className="text-slate-500">{bill.addressLine2}</div>}
                              <div className="text-slate-600">{[bill?.city, bill?.state].filter(Boolean).join(', ')}{bill?.pincode && ` — ${bill.pincode}`}</div>
                            </div>
                          </div>
                        )}
                        {(ship?.addressLine1 || ship?.city) && (
                          <div>
                            <div className="flex items-center gap-1 mb-1">
                              <Truck className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                              <span className="text-xs font-semibold text-slate-600">Ship To</span>
                            </div>
                            <div className="text-xs text-slate-700 leading-relaxed pl-4">
                              {ship?.addressLine1 && <div>{ship.addressLine1}</div>}
                              {ship?.addressLine2 && <div className="text-slate-500">{ship.addressLine2}</div>}
                              <div className="text-slate-600">{[ship?.city, ship?.state].filter(Boolean).join(', ')}{ship?.pincode && ` — ${ship.pincode}`}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Branch Location ── */}
                  {loc && (
                    <div className="mb-3">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-1.5">Branch Location</p>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                        <div className="text-xs text-slate-700 leading-relaxed">
                          <p className="font-semibold text-slate-900 text-sm">{loc.name}</p>
                          {loc.address?.street && <p>{loc.address.street}</p>}
                          <p>{[loc.address?.city, loc.address?.state].filter(Boolean).join(', ')}{loc.address?.pincode && ` — ${loc.address.pincode}`}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── Users ── */}
                  {users.length > 0 && (
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest">Users</p>
                        <span className="text-xs text-slate-500">{activeUsers.length} active · {users.length} total</span>
                      </div>
                      <div className="space-y-2">
                        {users.slice(0, 3).map(u => {
                          const name = u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim();
                          const initials = name.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
                          return (
                            <div key={u._id} className="flex items-center justify-between">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shrink-0">
                                  <span className="text-[10px] font-bold text-white">{initials}</span>
                                </div>
                                <span className="text-sm text-slate-800 truncate font-medium">{name}</span>
                              </div>
                              <span className="text-xs text-slate-500 shrink-0 ml-2 capitalize">{u.role?.replace('_', ' ')}</span>
                            </div>
                          );
                        })}
                        {users.length > 3 && (
                          <p className="text-xs text-slate-400 pl-9">+{users.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Settings + date ── */}
                  <div className="flex items-center justify-between mt-auto pt-1 flex-wrap gap-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      {branch.settings?.paymentTerms && (
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 uppercase tracking-wide">
                          {branch.settings.paymentTerms.replace('_', ' ')}
                        </span>
                      )}
                      {branch.settings?.accessModes?.map(m => (
                        <span key={m} className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">{m}</span>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(branch.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  {/* ── Actions ── */}
                  {!isViewOnly(branch._id) && (
                    <div className="pt-3 mt-3 border-t border-slate-100 flex gap-2">
                      <button
                        onClick={() => navigate(`/branches/${branch._id}/budget`)}
                        className="flex-1 text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        Budget
                      </button>
                      <button
                        onClick={() => navigate(`/branches/${branch._id}/users`)}
                        className="flex-1 text-xs font-semibold text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Users className="w-3.5 h-3.5" />
                        Users
                      </button>
                      <button
                        onClick={() => setDeleteDialog({ isOpen: true, branchId: branch._id, branchName: displayName })}
                        className="flex-1 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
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
