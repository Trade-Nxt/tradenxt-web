import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, Search, Eye, Trash2, UserCheck, UserX, X, Save, User, Phone, Building2, Briefcase, AlertTriangle, Shield, Mail, Calendar, Filter } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUserStore } from '@/stores/userStore';
import { userService } from '@/services/userService';
import { useNotification } from '@/hooks/useNotification';

interface EditUserForm {
  firstName: string;
  lastName: string;
  email: string;
  contactNo: string;
  departmentName: string;
  designation: string;
  branchName: string;
  branchLocation: string;
  role: string;
  status: 'active' | 'inactive';
}

export default function ManageUsersPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const { users } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<EditUserForm>({
    firstName: '', lastName: '', email: '', contactNo: '',
    departmentName: '', designation: '', branchName: '', branchLocation: '', role: '', status: 'active'
  });

  useEffect(() => {
    if (!isMainAdmin()) { navigate('/home'); return; }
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

  const handleViewUser = (user: any) => {
    setSelectedUser(user);
    setEditForm({
      firstName: user.firstName, lastName: user.lastName, email: user.email,
      contactNo: user.contactNo || '', departmentName: user.departmentName || '',
      designation: user.designation || '', branchName: user.branchId?.branchName || '',
      branchLocation: user.branchLocation || '', role: user.role, status: user.isActive ? 'active' : (user.status || 'active')
    });
    setEditMode(false);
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
    try {
      const response = await userService.updateUser(selectedUser._id, editForm);
      if (response.user) {
        const { updateUser } = useUserStore.getState();
        updateUser(selectedUser._id, editForm);
        setShowModal(false);
        setEditMode(false);
      } else {
        notify.error('Failed to update user');
      }
    } catch { notify.error('Failed to update user.'); }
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
          onClick={() => navigate('/create-user')}
          className="flex items-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all hover:shadow-lg"
        >
          <Plus className="w-4 h-4" /> Create User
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

      {/* User Cards Grid */}
      {filteredUsers.length === 0 ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-md p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-slate-300" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">No users found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or filter criteria</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredUsers.map((user) => (
            <div key={user._id} className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden group">
              <div className="h-1 w-full bg-gradient-to-r from-cyan-500 to-purple-600" />
              <div className="p-5">
                {/* User header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
                      <span className="text-white text-xs font-bold">
                        {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{user.firstName} {user.lastName}</h3>
                      <p className="text-xs text-slate-400">{user.email}</p>
                    </div>
                  </div>
                  {(user.status === 'active' || (user as any).isActive) ? (
                    <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Active</span>
                  ) : (
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200 px-2 py-0.5 rounded-full">Inactive</span>
                  )}
                </div>

                {/* Role & Branch Badges */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {user.role === 'central_admin' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg">
                      <Shield className="w-3 h-3" /> Central Admin
                    </span>
                  ) : user.role === 'branch_admin' ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 px-2.5 py-1 rounded-lg">
                      <Building2 className="w-3 h-3" /> Branch Admin{user.customerId?.customerType === 'main_admin' && !user.branchId ? ' - Headquarters' : ''}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-lg">
                      <Shield className="w-3 h-3" /> {user.role?.replace('_', ' ') || 'User'}
                    </span>
                  )}
                  {user.branchId && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-lg">
                      <Building2 className="w-3 h-3" /> {user.branchId.branchName}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="space-y-2 text-xs mb-4">
                  {(user as any).phone && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{(user as any).phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Joined {new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={() => handleViewUser(user)}
                    className="flex-1 text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" /> View / Edit
                  </button>
                  <button
                    onClick={() => handleDeleteUser(user)}
                    className="flex-1 text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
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

      {/* View/Edit Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-indigo-600 rounded-xl flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{selectedUser.firstName?.charAt(0)}{selectedUser.lastName?.charAt(0)}</span>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{editMode ? 'Edit User' : 'User Details'}</h2>
                  <p className="text-xs text-slate-400">{selectedUser.email}</p>
                </div>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Personal Info */}
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5"><User className="w-3 h-3" /> Personal</p>
                <div className="grid grid-cols-2 gap-3">
                  {['firstName', 'lastName', 'email', 'contactNo'].map(field => (
                    <div key={field}>
                      <label className="block text-[11px] text-slate-500 mb-1 capitalize">{field.replace(/([A-Z])/g, ' $1')}</label>
                      {editMode ? (
                        <input type={field === 'email' ? 'email' : 'text'} value={(editForm as any)[field]}
                          onChange={(e) => setEditForm({...editForm, [field]: e.target.value})}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-primary" />
                      ) : (
                        <p className="text-sm font-medium text-slate-900">{(selectedUser as any)[field] || '—'}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Work Info */}
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Briefcase className="w-3 h-3" /> Work</p>
                <div className="grid grid-cols-2 gap-3">
                  {[{k:'role',l:'Role'},{k:'status',l:'Status'},{k:'departmentName',l:'Department'},{k:'designation',l:'Designation'}].map(({k,l}) => (
                    <div key={k}>
                      <label className="block text-[11px] text-slate-500 mb-1">{l}</label>
                      {editMode && (k === 'role' || k === 'status') ? (
                        <select value={(editForm as any)[k]} onChange={(e) => setEditForm({...editForm, [k]: e.target.value})}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-primary">
                          {k === 'role' ? <><option value="branch_admin">Branch Admin</option><option value="central_admin">Central Admin</option></> :
                            <><option value="active">Active</option><option value="inactive">Inactive</option></>}
                        </select>
                      ) : editMode ? (
                        <input type="text" value={(editForm as any)[k]} onChange={(e) => setEditForm({...editForm, [k]: e.target.value})}
                          className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-primary" />
                      ) : (
                        <p className="text-sm font-medium text-slate-900 capitalize">{(selectedUser as any)[k]?.replace('_', ' ') || '—'}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Branch Info */}
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Building2 className="w-3 h-3" /> Branch</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Branch Name</label>
                    {editMode ? (
                      <input type="text" value={editForm.branchName} onChange={(e) => setEditForm({...editForm, branchName: e.target.value})}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-0 focus:border-primary" />
                    ) : (
                      <p className="text-sm font-medium text-slate-900">{selectedUser.branchId?.branchName || '—'}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">Branch Code</label>
                    <p className="text-sm font-medium text-slate-900">{selectedUser.branchId?.branchCode || '—'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setShowModal(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors">Close</button>
              {editMode ? (
                <>
                  <button onClick={() => setEditMode(false)}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-sm transition-colors">Cancel</button>
                  <button onClick={handleSaveUser}
                    className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold rounded-xl text-sm transition-all hover:shadow-lg">
                    <Save className="w-4 h-4" /> Save
                  </button>
                </>
              ) : (
                <button onClick={() => setEditMode(true)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold rounded-xl text-sm transition-all hover:shadow-lg">
                  Modify
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
