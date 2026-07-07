import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, Search, Pencil, Trash2, UserCheck, X, Save, Building2, AlertTriangle, Shield, Filter } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUserStore } from '@/stores/userStore';
import { userService } from '@/services/userService';
import { useNotification } from '@/hooks/useNotification';

interface EditUserForm {
  firstName: string;
  lastName: string;
  phone: string;
  password: string;
  changePassword: boolean;
}

const emptyAddForm = { firstName: '', lastName: '', email: '', contactNo: '', password: '', role: 'central_admin' };

export default function ManageUsersPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isCentralAdmin } = useAuthStore();
  const { users } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [editForm, setEditForm] = useState<EditUserForm>({
    firstName: '', lastName: '', phone: '', password: '', changePassword: false,
  });
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(emptyAddForm);
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);

  const { user } = useAuthStore();
  const locationLabel = user?.branchId ? (user.branchName || 'Branch') : 'Headquarters';

  useEffect(() => {
    if (!isCentralAdmin()) { navigate('/home'); return; }
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await userService.getAllUsers();
      if (response.users) {
        const { setUsers } = useUserStore.getState();
        setUsers(response.users);
      }
    } catch {
      const { setUsers } = useUserStore.getState();
      setUsers([]);
    } finally { setLoading(false); }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || user.role.toLowerCase().includes(filterRole.toLowerCase());
    return matchesSearch && matchesRole;
  });

  const handleEditUser = (user: any) => {
    setSelectedUser(user);
    setEditForm({ firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', password: '', changePassword: false });
    setShowModal(true);
  };

  const handleDeleteUser = (user: any) => { setUserToDelete(user); setShowDeleteDialog(true); };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    try {
      await userService.deleteUser(userToDelete._id);
      await fetchUsers();
    } catch (err: any) {
      if (err.response?.status === 404) await fetchUsers();
      else notify.error('Failed to delete user.');
    } finally { setShowDeleteDialog(false); setUserToDelete(null); }
  };

  const handleSaveUser = async () => {
    setSaving(true);
    try {
      const payload: any = {
        firstName: editForm.firstName,
        lastName: editForm.lastName,
        contactNo: editForm.phone,
      };
      if (editForm.changePassword && editForm.password.length >= 8) {
        payload.password = editForm.password;
      }
      const response = await userService.updateUser(selectedUser._id, payload);
      if (response.user) {
        const { updateUser } = useUserStore.getState();
        updateUser(selectedUser._id, { firstName: editForm.firstName, lastName: editForm.lastName });
        setShowModal(false);
      } else notify.error('Failed to update user');
    } catch { notify.error('Failed to update user.'); }
    finally { setSaving(false); }
  };

  const activeUsers = users.filter(u => u.status === 'active' || (u as any).isActive).length;
  const branchUsers = users.filter(u => u.role?.includes('branch')).length;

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

  return (
    <div className="space-y-5">
      {NotificationBanner}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{users.length} users · {activeUsers} active · {branchUsers} branch users</p>
        </div>
        <button
          onClick={() => { setAddForm(emptyAddForm); setAddError(''); setShowAddModal(true); }}
          className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
        >
          <Plus className="w-4 h-4" /> Add User
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-sky-500 to-blue-600 rounded-xl flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">{users.length}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Users</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-sm">
              <UserCheck className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">{activeUsers}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Active</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">{branchUsers}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Branch Users</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-sm">
              <Shield className="w-4 h-4 text-white" />
            </div>
          </div>
          <p className="text-xl font-bold text-slate-900">{users.length - branchUsers}</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider">Admins</p>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-100 rounded-2xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-0 focus:border-primary shadow-md"
          />
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-100 rounded-2xl px-4 shadow-md">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="py-3 text-sm border-none outline-none bg-transparent text-slate-700 cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admins</option>
            <option value="branch">Branch Users</option>
          </select>
        </div>
      </div>

      {/* User List */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-12 text-center">
          <Users className="w-10 h-10 text-slate-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-500">No users found</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden">
          {/* Table header */}
          <div className="grid grid-cols-[2fr_2fr_1.5fr_1.5fr_1fr_0.8fr_auto] gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>User</span>
            <span>Email</span>
            <span>Role</span>
            <span>Location</span>
            <span>Phone</span>
            <span>Status</span>
            <span className="w-16">Actions</span>
          </div>
          <div className="divide-y divide-slate-50">
            {filteredUsers.map((user) => {
              const isActive = (user as any).isActive || user.status === 'active';
              const branchDoc = user.branchId as any;
              const locationLabel = branchDoc
                ? (branchDoc.branchName || branchDoc.companyName)
                : 'Headquarters';
              const isBranch = !!branchDoc;
              const initials = `${user.firstName?.charAt(0) || ''}${user.lastName?.charAt(0) || ''}`;
              return (
                <div key={user._id}
                  className="grid grid-cols-[2fr_2fr_1.5fr_1.5fr_1fr_0.8fr_auto] gap-4 px-4 py-3 items-center hover:bg-slate-50/60 transition-colors group">
                  {/* Name + avatar */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shrink-0 overflow-hidden">
                      {(user as any).profileImage ? (
                        <img src={(user as any).profileImage} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-[10px] font-bold text-white">{initials}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{user.firstName} {user.lastName}</p>
                      <p className="text-[10px] text-slate-400">
                        Joined {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  {/* Email */}
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                  {/* Role */}
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md w-fit ${
                    user.role === 'central_admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-violet-50 text-violet-700'
                  }`}>
                    <Shield className="w-2.5 h-2.5" />
                    {user.role === 'central_admin' ? 'Central Admin' : 'Branch Admin'}
                  </span>
                  {/* Location */}
                  <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md w-fit ${
                    isBranch ? 'bg-amber-50 text-amber-700' : 'bg-green-50 text-green-700'
                  }`}>
                    <Building2 className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate max-w-[100px]">{locationLabel}</span>
                  </span>
                  {/* Phone */}
                  <p className="text-xs text-slate-500">{(user as any).phone || '—'}</p>
                  {/* Status */}
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md w-fit ${
                    isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                  }`}>
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                  {/* Actions */}
                  <div className="flex gap-1 w-16 justify-end">
                    <button onClick={() => handleEditUser(user)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors" title="Edit">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleDeleteUser(user)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer */}
      {filteredUsers.length > 0 && (
        <div className="text-center">
          <p className="text-xs text-slate-400">Showing {filteredUsers.length} of {users.length} users</p>
        </div>
      )}

      {/* Delete Confirmation */}
      {showDeleteDialog && userToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Delete User</h3>
                  <p className="text-xs text-slate-500">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-sm text-slate-700 mb-6">
                Are you sure you want to delete <strong>{userToDelete.firstName} {userToDelete.lastName}</strong>? This will permanently remove the user.
              </p>
              <div className="flex gap-3">
                <button onClick={() => { setShowDeleteDialog(false); setUserToDelete(null); }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">Cancel</button>
                <button onClick={confirmDelete}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors">Delete User</button>
              </div>
            </div>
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
                  <h2 className="text-sm font-bold text-slate-900">Add User</h2>
                  <p className="text-xs text-slate-400">{locationLabel}</p>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              setAddError('');
              if (addForm.contactNo.length !== 10) { setAddError('Phone must be exactly 10 digits'); return; }
              if (addForm.password.length < 8) { setAddError('Password must be at least 8 characters'); return; }
              setAdding(true);
              try {
                const payload: any = { ...addForm, userType: addForm.role };
                if (user?.branchId) payload.branchId = user.branchId;
                await userService.createUser(payload);
                setShowAddModal(false);
                fetchUsers();
              } catch (err: any) {
                setAddError(err.response?.data?.error || 'Failed to create user');
              } finally { setAdding(false); }
            }} className="p-6 space-y-4">
              {addError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3 py-2 rounded-lg text-xs">{addError}</div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">First Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={addForm.firstName}
                    onChange={(e) => setAddForm({ ...addForm, firstName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="John" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Last Name <span className="text-red-400">*</span></label>
                  <input type="text" required value={addForm.lastName}
                    onChange={(e) => setAddForm({ ...addForm, lastName: e.target.value })}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="Doe" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email <span className="text-red-400">*</span></label>
                <input type="email" required value={addForm.email}
                  onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="user@company.com" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone <span className="text-red-400">*</span></label>
                <input type="tel" required value={addForm.contactNo}
                  onChange={(e) => setAddForm({ ...addForm, contactNo: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  maxLength={10} inputMode="numeric"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="10-digit number" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password <span className="text-red-400">*</span></label>
                <input type="password" autoComplete="new-password" required value={addForm.password}
                  onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary" placeholder="Min 8 characters" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Role <span className="text-red-400">*</span></label>
                <select value={addForm.role}
                  onChange={(e) => setAddForm({ ...addForm, role: e.target.value })}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary">
                  <option value="central_admin">Central Admin — Manage and place orders</option>
                  <option value="branch_admin">Branch Admin — View and place orders</option>
                </select>
              </div>

              {/* Location (read-only) */}
              <div className="px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-xs text-blue-800">
                  <span className="font-semibold">Location:</span> {locationLabel}
                </p>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowAddModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={adding}
                  className="flex-1 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl text-sm transition-all hover:shadow-lg disabled:opacity-50">
                  {adding ? 'Adding...' : 'Add User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-lg flex items-center justify-center overflow-hidden">
                  {(selectedUser as any).profileImage ? (
                    <img src={(selectedUser as any).profileImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-white text-xs font-bold">
                      {selectedUser.firstName?.charAt(0)}{selectedUser.lastName?.charAt(0)}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{selectedUser.firstName} {selectedUser.lastName}</p>
                  <p className="text-xs text-slate-400">{selectedUser.email}</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Read-only info */}
              <div className="flex items-center gap-3 px-3 py-2.5 bg-slate-50 rounded-lg">
                <Shield className="w-4 h-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">Role</p>
                  <p className="text-sm font-semibold text-slate-700 capitalize">
                    {selectedUser.role?.replace('_', ' ')}
                  </p>
                </div>
                <div className="ml-auto">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wide">Location</p>
                  <p className="text-sm font-semibold text-slate-700">
                    {selectedUser.branchId
                      ? (selectedUser.branchId.branchName || selectedUser.branchId.companyName)
                      : 'Headquarters'}
                  </p>
                </div>
              </div>

              {/* Editable fields */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">First Name</label>
                  <input value={editForm.firstName} onChange={e => setEditForm(f => ({...f, firstName: e.target.value}))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Last Name</label>
                  <input value={editForm.lastName} onChange={e => setEditForm(f => ({...f, lastName: e.target.value}))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Phone</label>
                <input type="tel" inputMode="numeric" maxLength={10} value={editForm.phone}
                  onChange={e => setEditForm(f => ({...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10)}))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
              </div>

              {/* Password */}
              {!editForm.changePassword ? (
                <div className="flex items-center justify-between px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-700">Password</p>
                    <p className="text-xs text-slate-400">Already set</p>
                  </div>
                  <button type="button" onClick={() => setEditForm(f => ({...f, changePassword: true}))}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 border border-indigo-200 bg-white px-3 py-1.5 rounded-lg transition-colors">
                    Change Password
                  </button>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600">New Password</label>
                    <button type="button" onClick={() => setEditForm(f => ({...f, changePassword: false, password: ''}))}
                      className="text-xs text-slate-400 hover:text-slate-600">Cancel</button>
                  </div>
                  <input type="password" autoComplete="new-password" value={editForm.password}
                    onChange={e => setEditForm(f => ({...f, password: e.target.value}))}
                    placeholder="Min 8 characters"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300" />
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors">Cancel</button>
              <button onClick={handleSaveUser} disabled={saving}
                className="flex items-center gap-2 px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-lg text-sm transition-colors disabled:opacity-50">
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
