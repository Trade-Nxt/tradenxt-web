import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, User, Phone, Building, MapPin, Briefcase, Users, CheckCircle } from 'lucide-react';
import Header from '@/components/Header';
import { useAuthStore } from '@/stores/authStore';
import { useUserStore } from '@/stores/userStore';
import { userService } from '@/services/userService';
import { useNotification } from '@/hooks/useNotification';

interface CreateUserForm {
  firstName: string;
  lastName: string;
  email: string;
  contactNo: string;
  departmentName: string;
  designation: string;
  branchName: string;
  branchLocation: string;
}

export default function CreateUserPage() {
  const { notify, NotificationBanner } = useNotification();
  const navigate = useNavigate();
  const { isMainAdmin } = useAuthStore();
  const { addUser } = useUserStore();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [formData, setFormData] = useState<CreateUserForm>({
    firstName: '',
    lastName: '',
    email: '',
    contactNo: '',
    departmentName: '',
    designation: '',
    branchName: '',
    branchLocation: ''
  });
  const [errors, setErrors] = useState<Partial<CreateUserForm>>({});

  if (!isMainAdmin()) {
    navigate('/home');
    return null;
  }

  const validateForm = (): boolean => {
    const newErrors: Partial<CreateUserForm> = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.contactNo.trim()) {
      newErrors.contactNo = 'Contact number is required';
    } else if (!/^\d{10}$/.test(formData.contactNo.replace(/\D/g, ''))) {
      newErrors.contactNo = 'Please enter a valid 10-digit contact number';
    }

    if (!formData.departmentName.trim()) {
      newErrors.departmentName = 'Department name is required';
    }

    if (!formData.designation.trim()) {
      newErrors.designation = 'Designation is required';
    }

    if (!formData.branchName.trim()) {
      newErrors.branchName = 'Branch name is required';
    }

    if (!formData.branchLocation.trim()) {
      newErrors.branchLocation = 'Branch location is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      console.log('Starting user creation process...');
      
      const response = await userService.createUser(formData);
      console.log('User creation successful:', response);
      
      addUser({
        userName: `${formData.firstName} ${formData.lastName}`,
        contactNo: formData.contactNo,
        departmentName: formData.departmentName,
        designation: formData.designation,
        branchName: formData.branchName,
        branchLocation: formData.branchLocation
      });
      setShowSuccess(true);
    } catch (error) {
      console.error('Error:', error);
      notify.error('Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof CreateUserForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {NotificationBanner}
      <Header />
      
      {/* Success Modal */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 max-w-md mx-4 text-center shadow-2xl">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">User Created Successfully!</h3>
            <p className="text-slate-600 mb-6">The new user <strong>{formData.firstName} {formData.lastName}</strong> has been added to the system.</p>
            <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
              <h4 className="font-semibold text-slate-900 mb-2">User Details:</h4>
              <div className="space-y-1 text-sm text-slate-600">
                <p><span className="font-medium">Name:</span> {formData.firstName} {formData.lastName}</p>
                <p><span className="font-medium">Contact:</span> {formData.contactNo}</p>
                <p><span className="font-medium">Department:</span> {formData.departmentName}</p>
                <p><span className="font-medium">Designation:</span> {formData.designation}</p>
                <p><span className="font-medium">Branch:</span> {formData.branchName}</p>
                <p><span className="font-medium">Location:</span> {formData.branchLocation}</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/manage-users')}
              className="w-full px-6 py-3 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-lg transition-colors duration-150"
            >
              Go to User Management
            </button>
          </div>
        </div>
      )}
      
      {/* Page Header */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/manage-users')}
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors duration-150"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <nav className="flex items-center space-x-2 text-sm text-slate-500 mb-2">
                <button onClick={() => navigate('/home')} className="hover:text-slate-700">Dashboard</button>
                <span>/</span>
                <button onClick={() => navigate('/manage-users')} className="hover:text-slate-700">User Management</button>
                <span>/</span>
                <span className="text-slate-900 font-medium">Create User</span>
              </nav>
              <h1 className="text-3xl font-bold text-slate-900">Create New User</h1>
              <p className="text-slate-600 mt-2">Add a new user to the system with all required information</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* User Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <User className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">User Information</h2>
                <p className="text-sm text-slate-600">Basic user details and contact information</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleInputChange('firstName', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                    errors.firstName ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="Enter first name"
                />
                {errors.firstName && (
                  <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Last Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleInputChange('lastName', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                    errors.lastName ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="Enter last name"
                />
                {errors.lastName && (
                  <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                    errors.email ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="Enter email address"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Contact Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="tel"
                    value={formData.contactNo}
                    onChange={(e) => handleInputChange('contactNo', e.target.value)}
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                      errors.contactNo ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                    placeholder="Enter 10-digit mobile number"
                  />
                </div>
                {errors.contactNo && (
                  <p className="mt-1 text-sm text-red-600">{errors.contactNo}</p>
                )}
              </div>
            </div>
          </div>

          {/* Department Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Department & Role</h2>
                <p className="text-sm text-slate-600">Department and designation details</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Department Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.departmentName}
                    onChange={(e) => handleInputChange('departmentName', e.target.value)}
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                      errors.departmentName ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                    placeholder="e.g., Sales, Marketing, IT"
                  />
                </div>
                {errors.departmentName && (
                  <p className="mt-1 text-sm text-red-600">{errors.departmentName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Designation <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.designation}
                  onChange={(e) => handleInputChange('designation', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                    errors.designation ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="e.g., Manager, Executive, Analyst"
                />
                {errors.designation && (
                  <p className="mt-1 text-sm text-red-600">{errors.designation}</p>
                )}
              </div>
            </div>
          </div>

          {/* Branch Information */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Building className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Branch Details</h2>
                <p className="text-sm text-slate-600">Branch assignment and location information</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Branch Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.branchName}
                  onChange={(e) => handleInputChange('branchName', e.target.value)}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                    errors.branchName ? 'border-red-300 bg-red-50' : 'border-slate-300'
                  }`}
                  placeholder="e.g., Mumbai Branch, Delhi Branch"
                />
                {errors.branchName && (
                  <p className="mt-1 text-sm text-red-600">{errors.branchName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Branch Location <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={formData.branchLocation}
                    onChange={(e) => handleInputChange('branchLocation', e.target.value)}
                    className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 ${
                      errors.branchLocation ? 'border-red-300 bg-red-50' : 'border-slate-300'
                    }`}
                    placeholder="e.g., Andheri West, Connaught Place"
                  />
                </div>
                {errors.branchLocation && (
                  <p className="mt-1 text-sm text-red-600">{errors.branchLocation}</p>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-200">
            <button
              type="button"
              onClick={() => navigate('/manage-users')}
              className="px-6 py-3 text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 font-medium transition-colors duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-600 text-white font-bold rounded-lg transition-colors duration-150 shadow-lg hover:shadow-xl text-lg"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating User...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Create User
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}