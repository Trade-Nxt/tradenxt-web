import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import { Plus, User, Mail, Phone, Shield, X, ArrowLeft, Building2, Users, Calendar } from 'lucide-react';

interface BranchUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

interface Branch {
  _id: string;
  branchName: string;
  branchCode: string;
  gstin?: string;
  contactDetails?: { email: string; phone: string };
}

export default function BranchUsersPage() {
  const { id: branchId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [users, setUsers] = useState<BranchUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    contactNo: '',
    password: '',
    role: 'branch_admin'
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isMainAdmin()) { navigate('/home'); return; }
    if (branchId) fetchBranchAndUsers();
  }, [branchId]);

  const fetchBranchAndUsers = async () => {
    try {
      const branchData = await branchService.getBranchById(branchId!);
      setBranch(branchData.branch);
      try {
        const usersData = await branchService.getBranchUsers(branchId!);
        setUsers(usersData.users || []);
      } catch { setUsers([]); }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally { setLoading(false); }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await branchService.createBranchUser(branchId!, formData);
      setShowAddModal(false);
      setFormData({ firstName: '', lastName: '', email: '', contactNo: '', password: '', role: 'branch_admin' });
      fetchBranchAndUsers();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading users...</p>
        </div>
      </div>
    );
  }

  const activeCount = users.filter(u => u.isActive).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/branches')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-900">Branch Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} user{users.length !== 1 ? 's' : ''} · {activeCount} active</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
        >
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* Branch Info */}
      {branch && (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-5 flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md flex-shrink-0">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-bold text-slate-900">{branch.branchName}</h2>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{branch.branchCode}</span>
              {(branch as any).gstin && (
                <span className="text-xs font-mono bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">GST: {(branch as any).gstin}</span>
              )}
              {(branch as any).contactDetails?.email && (
                <span className="text-xs text-slate-500">{(branch as any).contactDetails.email}</span>
              )}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-6">
            <div className="text-center">
              <p className="text-xl font-bold text-slate-900">{users.length}</p>
              <p className="text-[10px] text-slate-400 uppercase">Total</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-emerald-600">{activeCount}</p>
              <p className="text-[10px] text-slate-400 uppercase">Active</p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm">{error}</div>
      )}

      {/* Users List */}
      {users.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">No Users Yet</h3>
          <p className="text-slate-500 text-sm mb-6">Add users to this branch to get started</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
          >
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
          {/* Column headers */}
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50">
            <div className="col-span-4 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">User</div>
            <div className="col-span-3 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Contact</div>
            <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Role</div>
            <div className="col-span-1 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Status</div>
            <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Created</div>
          </div>

          <div className="divide-y divide-slate-100">
            {users.map((user) => (
              <div key={user._id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  {/* User info */}
                  <div className="col-span-4 flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
                      <span className="text-white text-xs font-bold">
                        {user.name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'U'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                      <p className="text-xs text-slate-400 truncate">{user.email}</p>
                    </div>
                  </div>

                  {/* Contact */}
                  <div className="col-span-3 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="text-xs text-slate-600">{user.phone || '—'}</span>
                  </div>

                  {/* Role */}
                  <div className="col-span-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-full">
                      <Shield className="w-2.5 h-2.5" />
                      {user.role === 'branch_admin' ? 'Branch Admin' : user.role}
                    </span>
                  </div>

                  {/* Status */}
                  <div className="col-span-1">
                    {user.isActive ? (
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Active</span>
                    ) : (
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full">Inactive</span>
                    )}
                  </div>

                  {/* Created */}
                  <div className="col-span-2 flex items-center gap-1.5">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100">
            <p className="text-xs text-slate-400">
              Showing <span className="font-semibold text-slate-600">{users.length}</span> user{users.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Plus className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Add Branch User</h2>
                  <p className="text-xs text-slate-400">{branch?.branchName}</p>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">First Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-0 focus:border-primary" placeholder="John" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Last Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-0 focus:border-primary" placeholder="Doe" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email <span className="text-red-400">*</span></label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" required value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-0 focus:border-primary" placeholder="user@company.com" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone <span className="text-red-400">*</span></label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="tel" required value={formData.contactNo} onChange={(e) => setFormData({ ...formData, contactNo: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-0 focus:border-primary" placeholder="+91 98765 43210" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password <span className="text-red-400">*</span></label>
                <input type="password" required minLength={6} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-0 focus:border-primary" placeholder="Min 6 characters" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role</label>
                <div className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50">
                  <Shield className="w-4 h-4 text-violet-500" />
                  <span className="text-sm text-slate-700 font-medium">Branch Admin</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl text-sm transition-all hover:shadow-lg disabled:opacity-50">
                  {submitting ? 'Adding...' : 'Add User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
