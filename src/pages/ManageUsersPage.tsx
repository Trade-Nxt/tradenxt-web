import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, Search, Filter, Eye, Trash2, UserCheck, UserX, X, Save, User, Phone, Building, MapPin, Briefcase, AlertTriangle } from 'lucide-react';
import Header from '@/components/Header';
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
  const { users, initializeUsers, updateUser, deleteUser } = useUserStore();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState<EditUserForm>({
    firstName: '',
    lastName: '',
    email: '',
    contactNo: '',
    departmentName: '',
    designation: '',
    branchName: '',
    branchLocation: '',
    role: '',
    status: 'active'
  });

  useEffect(() => {
    console.log('ManageUsersPage: useEffect triggered');
    console.log('isMainAdmin:', isMainAdmin());
    
    if (!isMainAdmin()) {
      console.log('User is not main admin, redirecting to home');
      navigate('/home');
      return;
    }
    
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      console.log('Fetching users from API...');
      const response = await userService.getAllUsers();
      console.log('API Response:', response);
      
      if (response.users) {
        // Clear store and populate with fresh API data
        const { setUsers } = useUserStore.getState();
        setUsers(response.users);
        console.log('Users loaded from database:', response.users);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
      // Don't use mock data, just show empty state
      const { setUsers } = useUserStore.getState();
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = `${user.firstName} ${user.lastName} ${user.email}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = filterRole === 'all' || user.role.toLowerCase().includes(filterRole.toLowerCase());
    return matchesSearch && matchesRole;
  });

  console.log('Current users:', users);
  console.log('Filtered users:', filteredUsers);
  console.log('Loading state:', loading);
  console.log('Show modal:', showModal);
  console.log('Show delete dialog:', showDeleteDialog);

  const handleViewUser = (user: any) => {
    console.log('View user clicked:', user);
    setSelectedUser(user);
    setEditForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      contactNo: user.contactNo || '',
      departmentName: user.departmentName || '',
      designation: user.designation || '',
      branchName: user.branchId?.branchName || '',
      branchLocation: user.branchLocation || '',
      role: user.role,
      status: user.status
    });
    setEditMode(false);
    setShowModal(true);
    console.log('Modal should be showing now');
  };

  const handleDeleteUser = (user: any) => {
    console.log('Delete user clicked:', user);
    setUserToDelete(user);
    setShowDeleteDialog(true);
    console.log('Delete dialog should be showing now');
  };

  const confirmDelete = async () => {
    console.log('Confirming delete for user:', userToDelete);
    if (userToDelete) {
      try {
        console.log('Calling API to delete user:', userToDelete._id);
        const response = await userService.deleteUser(userToDelete._id);
        console.log('Delete API response:', response);
        
        // API returns { message: 'User deleted successfully' } on success
        if (response.message) {
          console.log('User deleted successfully from database');
          // Refresh the user list from API
          await fetchUsers();
        } else {
          console.error('API delete failed:', response.message);
          notify.error('Failed to delete user: ' + (response.message || 'Unknown error'));
        }
      } catch (error) {
        console.error('Delete API call failed:', error);
        // If user doesn't exist (404), just refresh from API
        if (error.response?.status === 404) {
          await fetchUsers();
        } else {
          notify.error('Failed to delete user. Please try again.');
        }
      } finally {
        setShowDeleteDialog(false);
        setUserToDelete(null);
      }
    }
  };

  const handleSaveUser = async () => {
    console.log('Saving user changes:', editForm);
    const updatedData = {
      firstName: editForm.firstName,
      lastName: editForm.lastName,
      email: editForm.email,
      contactNo: editForm.contactNo,
      departmentName: editForm.departmentName,
      designation: editForm.designation,
      branchName: editForm.branchName,
      branchLocation: editForm.branchLocation,
      role: editForm.role,
      status: editForm.status
    };
    
    try {
      console.log('Calling API to update user:', selectedUser._id);
      const response = await userService.updateUser(selectedUser._id, updatedData);
      console.log('Update API response:', response);
      
      if (response.success) {
        // Update local store only after successful API update
        const storeUpdateData = {
          ...updatedData,
          branchId: {
            branchName: editForm.branchName,
            branchCode: selectedUser.branchId?.branchCode || editForm.branchName.substring(0, 3).toUpperCase() + '001'
          }
        };
        updateUser(selectedUser._id, storeUpdateData);
        console.log('User updated successfully in database and local store');
        setShowModal(false);
        setEditMode(false);
      } else {
        console.error('API update failed:', response.message);
        notify.error('Failed to update user: ' + (response.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Update API call failed:', error);
      notify.error('Failed to update user. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {NotificationBanner}
      <Header />
      
      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && userToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full shadow-2xl">
            <div className="p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Delete User</h3>
                  <p className="text-sm text-slate-600">This action cannot be undone</p>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-slate-700">
                  Are you sure you want to delete <strong>{userToDelete.firstName} {userToDelete.lastName}</strong>?
                </p>
                <p className="text-sm text-slate-500 mt-2">
                  This will permanently remove the user from the system.
                </p>
              </div>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setUserToDelete(null);
                  }}
                  className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium transition-colors duration-150"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors duration-150"
                >
                  Delete User
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* User View/Edit Modal */}
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900">
                  {editMode ? 'Edit User' : 'View User Details'}
                </h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Personal Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">First Name</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.firstName}
                        onChange={(e) => setEditForm({...editForm, firstName: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.firstName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Last Name</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.lastName}
                        onChange={(e) => setEditForm({...editForm, lastName: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.lastName}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    {editMode ? (
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.email}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number</label>
                    {editMode ? (
                      <input
                        type="tel"
                        value={editForm.contactNo}
                        onChange={(e) => setEditForm({...editForm, contactNo: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.contactNo || 'N/A'}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Work Information */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-4 flex items-center gap-2">
                  <Briefcase className="w-5 h-5" />
                  Work Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.departmentName}
                        onChange={(e) => setEditForm({...editForm, departmentName: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.departmentName || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Designation</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.designation}
                        onChange={(e) => setEditForm({...editForm, designation: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.designation || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                    {editMode ? (
                      <select
                        value={editForm.role}
                        onChange={(e) => setEditForm({...editForm, role: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        <option value="Branch User">Branch User</option>
                        <option value="Main Admin">Main Admin</option>
                      </select>
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.role}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    {editMode ? (
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({...editForm, status: e.target.value as 'active' | 'inactive'})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900 capitalize">{selectedUser.status}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Branch Information */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-4 flex items-center gap-2">
                  <Building className="w-5 h-5" />
                  Branch Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Branch Name</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.branchName}
                        onChange={(e) => setEditForm({...editForm, branchName: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.branchId?.branchName || 'N/A'}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Branch Location</label>
                    {editMode ? (
                      <input
                        type="text"
                        value={editForm.branchLocation}
                        onChange={(e) => setEditForm({...editForm, branchLocation: e.target.value})}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    ) : (
                      <p className="px-3 py-2 bg-slate-50 rounded-lg text-slate-900">{selectedUser.branchLocation || 'N/A'}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-200 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium"
              >
                Close
              </button>
              {editMode ? (
                <>
                  <button
                    onClick={() => setEditMode(false)}
                    className="px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveUser}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-lg"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setEditMode(true)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-medium rounded-lg"
                >
                  Modify
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <nav className="flex items-center space-x-2 text-sm text-slate-500 mb-2">
                <button onClick={() => navigate('/home')} className="hover:text-slate-700">Dashboard</button>
                <span>/</span>
                <span className="text-slate-900 font-medium">User Management</span>
              </nav>
              <h1 className="text-3xl font-bold text-slate-900">Manage Users</h1>
              <p className="text-slate-600 mt-2">Create, edit, and manage user accounts across all branches</p>
            </div>
            <button
              onClick={() => navigate('/create-user')}
              className="flex items-center gap-2 px-6 py-3 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg"
            >
              <Plus className="w-5 h-5" />
              Create User
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-slate-500" />
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Main Admin</option>
                  <option value="branch">Branch User</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Users ({filteredUsers.length})</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Branch</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {filteredUsers.map((user) => (
                  <tr key={user._id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 gradient-brand rounded-full flex items-center justify-center text-white font-medium text-sm">
                          {user.firstName.charAt(0)}{user.lastName.charAt(0)}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</div>
                          <div className="text-sm text-slate-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        user.role === 'Main Admin' 
                          ? 'bg-primary-100 text-primary-800' 
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">
                      {user.branchId ? (
                        <div>
                          <div className="font-medium">{user.branchId.branchName}</div>
                          <div className="text-slate-500">{user.branchId.branchCode}</div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                        user.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {user.status === 'active' ? (
                          <>
                            <UserCheck className="w-3 h-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <UserX className="w-3 h-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleViewUser(user);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150 text-sm font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          <span className="hidden sm:inline">View</span>
                        </button>
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteUser(user);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors duration-150 text-sm font-medium"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 mb-2">No users found</h3>
              <p className="text-slate-500">Try adjusting your search or filter criteria</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}