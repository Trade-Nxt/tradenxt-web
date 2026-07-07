import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import { Plus, Phone, Shield, X, ArrowLeft, Building2, Users, Calendar, Pencil, Trash2, Lock } from 'lucide-react';

interface BranchUser {
  _id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

interface Branch {
  _id: string;
  branchName?: string;
  companyName?: string;
  branchCode: string;
  contactDetails?: { email: string; phone: string };
  addresses?: any;
}

const emptyForm = { firstName: '', lastName: '', email: '', contactNo: '', password: '', role: 'central_admin' };

export default function BranchUsersPage() {
  const { id: branchId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isMainAdmin, isCentralAdmin } = useAuthStore();
  const [branch, setBranch] = useState<Branch | null>(null);
  const [users, setUsers] = useState<BranchUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<BranchUser | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isCentralAdmin()) { navigate('/home'); return; }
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

  const openAdd = () => {
    setEditingUser(null);
    setFormData(emptyForm);
    setShowChangePassword(false);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (user: BranchUser) => {
    setEditingUser(user);
    const parts = user.name?.split(' ') || [];
    setFormData({
      firstName: user.firstName || parts[0] || '',
      lastName: user.lastName || parts.slice(1).join(' ') || '',
      email: user.email,
      contactNo: user.phone || '',
      password: '',
      role: user.role || 'central_admin',
    });
    setShowChangePassword(false);
    setFormError('');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (formData.contactNo.length !== 10) { setFormError('Phone must be exactly 10 digits'); return; }
    if (!editingUser && formData.password.length < 8) { setFormError('Password must be at least 8 characters'); return; }
    if (editingUser && showChangePassword && formData.password.length < 8) { setFormError('Password must be at least 8 characters'); return; }

    setSubmitting(true);
    try {
      if (editingUser) {
        const payload: any = { firstName: formData.firstName, lastName: formData.lastName, phone: formData.contactNo };
        if (showChangePassword && formData.password) payload.password = formData.password;
        await branchService.updateBranchUser(branchId!, editingUser._id, payload);
      } else {
        await branchService.createBranchUser(branchId!, formData);
      }
      setShowModal(false);
      fetchBranchAndUsers();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to save user');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (userId: string) => {
    try {
      await branchService.deleteBranchUser(branchId!, userId);
      setDeleteConfirm(null);
      fetchBranchAndUsers();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete user');
    }
  };

  const locationName = (branch as any)?.addresses?.locations?.[0]?.name
    || branch?.branchName || branch?.companyName || '';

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
          <h1 className="text-2xl font-extrabold text-slate-900">{branch?.branchName || branch?.companyName || 'Branch Users'}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} user{users.length !== 1 ? 's' : ''} · {activeCount} active</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg">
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
            <h2 className="text-lg font-extrabold text-slate-900">{branch.branchName || branch.companyName}</h2>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">{branch.branchCode}</span>
              {(branch as any).gstin && (
                <span className="text-xs font-mono bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded">GST: {(branch as any).gstin}</span>
              )}
              {branch.contactDetails?.email && (
                <span className="text-xs text-slate-500">{branch.contactDetails.email}</span>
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
          <button onClick={openAdd} className="inline-flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg">
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md overflow-hidden">
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50">
            <div className="col-span-4 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">User</div>
            <div className="col-span-3 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Contact</div>
            <div className="col-span-2 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Role</div>
            <div className="col-span-1 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Status</div>
            <div className="col-span-1 text-[11px] font-semibold text-slate-400 uppercase tracking-widest">Created</div>
            <div className="col-span-1" />
          </div>
          <div className="divide-y divide-slate-100">
            {users.map((user) => (
              <div key={user._id} className="px-6 py-4 hover:bg-slate-50 transition-colors">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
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
                  <div className="col-span-3 flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="text-xs text-slate-600">{user.phone || '—'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                      user.role === 'central_admin' ? 'text-indigo-700 bg-indigo-50 border-indigo-200' : 'text-violet-700 bg-violet-50 border-violet-200'
                    }`}>
                      <Shield className="w-2.5 h-2.5" /> {user.role === 'central_admin' ? 'Central Admin' : 'Branch Admin'}
                    </span>
                  </div>
                  <div className="col-span-1">
                    {user.isActive
                      ? <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Active</span>
                      : <span className="text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full">Inactive</span>
                    }
                  </div>
                  <div className="col-span-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  <div className="col-span-1 flex items-center justify-end gap-1">
                    <button onClick={() => openEdit(user)} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteConfirm(user._id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="px-6 py-3 bg-slate-50 border-t border-slate-100">
            <p className="text-xs text-slate-400">Showing <span className="font-semibold text-slate-600">{users.length}</span> user{users.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-xl flex items-center justify-center">
                  {editingUser ? <Pencil className="w-4 h-4 text-white" /> : <Plus className="w-4 h-4 text-white" />}
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{editingUser ? 'Edit User' : 'Add Branch User'}</h2>
                  <p className="text-xs text-slate-400">{branch?.branchName || branch?.companyName}</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg text-xs">{formError}</div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">First Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="John" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Last Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="Doe" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email <span className="text-red-400">*</span></label>
                <input type="email" required value={formData.email} disabled={!!editingUser}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary disabled:bg-slate-50 disabled:text-slate-400" placeholder="user@company.com" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone <span className="text-red-400">*</span></label>
                <input type="tel" required value={formData.contactNo}
                  onChange={(e) => setFormData({ ...formData, contactNo: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  maxLength={10} inputMode="numeric"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="10-digit number" />
              </div>

              {/* Password */}
              {editingUser && !showChangePassword ? (
                <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-slate-400" />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Password</p>
                      <p className="text-xs text-slate-400">Already set</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setShowChangePassword(true)}
                    className="text-xs font-semibold text-primary border border-primary/30 hover:border-primary bg-white px-3 py-1.5 rounded-lg transition-colors">
                    Change Password
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-600">
                      {editingUser ? 'New Password' : 'Password'} <span className="text-red-400">*</span>
                    </label>
                    {editingUser && (
                      <button type="button" onClick={() => { setShowChangePassword(false); setFormData(f => ({ ...f, password: '' })); }}
                        className="text-xs text-slate-400 hover:text-slate-600">Cancel change</button>
                    )}
                  </div>
                  <input type="password" autoComplete="new-password" value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="Min 8 characters" />
                </div>
              )}

              {/* Role */}
              {editingUser ? (
                <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide">Role</p>
                    <p className="text-sm font-semibold text-slate-700">
                      {formData.role === 'central_admin' ? 'Central Admin' : 'Branch Admin'}
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role <span className="text-red-400">*</span></label>
                  <select value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary">
                    <option value="central_admin">Central Admin — Manage and place orders</option>
                    <option value="branch_admin">Branch Admin — View and place orders</option>
                  </select>
                </div>
              )}

              {/* Location access */}
              {locationName && (
                <div className="px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
                  <p className="text-xs text-blue-800">
                    <span className="font-semibold">Location access (auto-assigned):</span> {locationName}
                  </p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl text-sm transition-all hover:shadow-lg disabled:opacity-50">
                  {submitting ? (editingUser ? 'Updating...' : 'Adding...') : (editingUser ? 'Update User' : 'Add User')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete User?</h3>
            <p className="text-sm text-slate-500">This action cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
