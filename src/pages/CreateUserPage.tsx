import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, CheckCircle, AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useUserStore } from '@/stores/userStore';
import { userService } from '@/services/userService';
import { branchService } from '@/services/branchService';
import { useNotification } from '@/hooks/useNotification';

interface CreateUserForm {
  firstName: string;
  lastName: string;
  email: string;
  contactNo: string;
  departmentName: string;
  designation: string;
  branchId: string;
  branchName: string;
  branchLocation: string;
}

const inputClass = (err?: string) =>
  `w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-0 transition-colors ${
    err ? 'border-red-300 bg-red-50/50 focus:border-red-400' : 'border-slate-200 focus:border-primary'
  }`;

export default function CreateUserPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const { addUser } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const [branches, setBranches] = useState<any[]>([]);
  const [formData, setFormData] = useState<CreateUserForm>({
    firstName: '', lastName: '', email: '', contactNo: '',
    departmentName: '', designation: '', branchId: '', branchName: '', branchLocation: ''
  });
  const [errors, setErrors] = useState<Partial<CreateUserForm>>({});

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const customerId = useAuthStore.getState().user?.customerId || '';
        const data = await branchService.getBranches(customerId);
        setBranches(data.branches || []);
      } catch { /* silent */ }
    };
    fetchBranches();
  }, []);

  if (!isMainAdmin()) {
    navigate('/home');
    return null;
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateUserForm> = {};
    if (!formData.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Please enter a valid email';
    if (!formData.contactNo.trim()) newErrors.contactNo = 'Contact number is required';
    else if (!/^\d{10}$/.test(formData.contactNo.replace(/\D/g, ''))) newErrors.contactNo = 'Enter a valid 10-digit number';
    if (!formData.departmentName.trim()) newErrors.departmentName = 'Department is required';
    if (!formData.designation.trim()) newErrors.designation = 'Designation is required';
    if (!formData.branchId) newErrors.branchName = 'Branch selection is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const payload: any = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        contactNo: formData.contactNo,
        departmentName: formData.departmentName,
        designation: formData.designation,
        role: 'branch_admin',
        userType: 'branch_admin',
        branchId: formData.branchId || undefined,
      };
      await userService.createUser(payload as any);
      addUser({
        userName: `${formData.firstName} ${formData.lastName}`,
        contactNo: formData.contactNo,
        departmentName: formData.departmentName,
        designation: formData.designation,
        branchName: formData.branchName,
        branchLocation: formData.branchLocation
      });
      setShowSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof CreateUserForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const sectionClass = 'bg-white border border-slate-100 rounded-2xl shadow-md p-6 space-y-4';
  const sectionTitle = 'text-base font-semibold text-slate-800 mb-1';
  const sectionSub = 'text-xs text-slate-400 mb-4';

  return (
    <div className="space-y-5">
      {NotificationBanner}

      {/* Success Modal */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden p-6 text-center">
            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-7 h-7 text-emerald-600" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">User Created Successfully!</h3>
            <p className="text-sm text-slate-500 mb-5">
              <strong>{formData.firstName} {formData.lastName}</strong> has been added to the system.
            </p>
            <div className="bg-slate-50 rounded-xl p-4 mb-5 text-left space-y-1 text-sm text-slate-600">
              <p><span className="font-medium text-slate-700">Name:</span> {formData.firstName} {formData.lastName}</p>
              <p><span className="font-medium text-slate-700">Email:</span> {formData.email}</p>
              <p><span className="font-medium text-slate-700">Department:</span> {formData.departmentName}</p>
              <p><span className="font-medium text-slate-700">Branch:</span> {formData.branchName}</p>
            </div>
            <button onClick={() => navigate('/manage-users')}
              className="w-full bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3 rounded-xl text-sm transition-all hover:shadow-lg">
              Go to User Management
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/manage-users')} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New User</h1>
          <p className="text-sm text-slate-500 mt-0.5">Add a new user with all required details</p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* User Information */}
        <div className={sectionClass}>
          <div>
            <h2 className={sectionTitle}>User Information</h2>
            <p className={sectionSub}>Basic details and contact information</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                First Name <span className="text-red-500">*</span>
              </label>
              <input type="text" value={formData.firstName}
                onChange={e => handleInputChange('firstName', e.target.value)}
                placeholder="Enter first name" className={inputClass(errors.firstName)} />
              {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input type="text" value={formData.lastName}
                onChange={e => handleInputChange('lastName', e.target.value)}
                placeholder="Enter last name" className={inputClass(errors.lastName)} />
              {errors.lastName && <p className="text-xs text-red-500 mt-1">{errors.lastName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input type="email" value={formData.email}
                onChange={e => handleInputChange('email', e.target.value)}
                placeholder="user@example.com" className={inputClass(errors.email)} />
              {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Contact Number <span className="text-red-500">*</span>
              </label>
              <input type="tel" value={formData.contactNo}
                onChange={e => handleInputChange('contactNo', e.target.value)}
                placeholder="10-digit mobile number" className={inputClass(errors.contactNo)} />
              {errors.contactNo && <p className="text-xs text-red-500 mt-1">{errors.contactNo}</p>}
            </div>
          </div>
        </div>

        {/* Department & Role */}
        <div className={sectionClass}>
          <div>
            <h2 className={sectionTitle}>Department & Role</h2>
            <p className={sectionSub}>Department and designation details</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Department Name <span className="text-red-500">*</span>
              </label>
              <input type="text" value={formData.departmentName}
                onChange={e => handleInputChange('departmentName', e.target.value)}
                placeholder="e.g. Sales, Marketing, IT" className={inputClass(errors.departmentName)} />
              {errors.departmentName && <p className="text-xs text-red-500 mt-1">{errors.departmentName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Designation <span className="text-red-500">*</span>
              </label>
              <input type="text" value={formData.designation}
                onChange={e => handleInputChange('designation', e.target.value)}
                placeholder="e.g. Manager, Executive" className={inputClass(errors.designation)} />
              {errors.designation && <p className="text-xs text-red-500 mt-1">{errors.designation}</p>}
            </div>
          </div>
        </div>

        {/* Branch Details */}
        <div className={sectionClass}>
          <div>
            <h2 className={sectionTitle}>Branch Assignment</h2>
            <p className={sectionSub}>Select the branch this user belongs to</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Branch <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.branchId}
                onChange={e => {
                  const selected = branches.find(b => b._id === e.target.value);
                  setFormData(prev => ({
                    ...prev,
                    branchId: e.target.value,
                    branchName: selected?.branchName || '',
                    branchLocation: selected?.billToAddress?.city || selected?.addresses?.billing?.city || ''
                  }));
                  if (errors.branchName) setErrors(prev => ({ ...prev, branchName: undefined }));
                }}
                className={inputClass(errors.branchName)}
              >
                <option value="">Select a branch...</option>
                {branches.map(b => (
                  <option key={b._id} value={b._id}>
                    {b.branchName} {b.billToAddress?.city ? `— ${b.billToAddress.city}` : ''}
                  </option>
                ))}
              </select>
              {errors.branchName && <p className="text-xs text-red-500 mt-1">{errors.branchName}</p>}
              {branches.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">No branches found. Please create a branch first.</p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate('/manage-users')} disabled={loading}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3.5 rounded-xl transition-colors disabled:opacity-50 text-sm">
            Cancel
          </button>
          <button type="submit" disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-white hover:text-slate-800 border-2 border-slate-800 text-white font-semibold py-3.5 rounded-xl transition-all hover:shadow-lg disabled:opacity-50 text-sm">
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Creating…
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Create User
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
