import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import api from '@/services/api';
import { ArrowLeft, ArrowRight, Check, CheckCircle, AlertCircle, Save } from 'lucide-react';

// ─── Constants ────────────────────────────────────────────────────────────────

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry',
];

const STEPS = [
  { id: 1, name: 'Branch Details' },
  { id: 2, name: 'Address' },
  { id: 3, name: 'Location Setup' },
  { id: 4, name: 'Users' },
  { id: 5, name: 'Documents' },
  { id: 6, name: 'Settings' },
];

// ─── Shared input style ────────────────────────────────────────────────────────

const inp = (err?: string) =>
  `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
    err ? 'border-red-300 bg-red-50/40' : 'border-gray-300'
  }`;

// ─── Data shape ───────────────────────────────────────────────────────────────

interface AddressData {
  addressLine1: string; addressLine2: string;
  city: string; state: string; pincode: string; country: string;
}

const emptyAddress = (): AddressData => ({
  addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', country: 'India',
});

interface BranchData {
  details: {
    branchName: string; primaryContact: string; email: string;
    phone: string; alternatePhone: string; gstin: string; gstTradeName: string;
    panNumber: string; initialBudget: string;
  };
  billToAddress: AddressData;
  shipToAddress: AddressData;
  location: { name: string; street: string; city: string; state: string; pincode: string } | null;
  users: any[];
  documents: any[];
  settings: { accessModes: string[]; paymentTerms: string };
}

const initialData = (): BranchData => ({
  details: { branchName: '', primaryContact: '', email: '', phone: '', alternatePhone: '', gstin: '', gstTradeName: '', panNumber: '', initialBudget: '' },
  billToAddress: emptyAddress(),
  shipToAddress: emptyAddress(),
  location: null,
  users: [],
  documents: [],
  settings: { accessModes: ['web'], paymentTerms: 'net_30' },
});

// ─── Step 1: Branch Details ───────────────────────────────────────────────────

function StepBranchDetails({
  data, onChange,
}: {
  data: BranchData['details'];
  onChange: (d: BranchData['details']) => void;
}) {
  const [gstinError, setGstinError] = useState('');
  const [gstStateCode, setGstStateCode] = useState(
    data.gstin.length === 15 && GSTIN_REGEX.test(data.gstin) ? data.gstin.substring(0, 2) : ''
  );

  const set = (field: keyof BranchData['details'], val: string) =>
    onChange({ ...data, [field]: val });

  const handleGstin = (val: string) => {
    const v = val.toUpperCase().replace(/\s/g, '');
    onChange({ ...data, gstin: v });
    setGstinError('');
    if (v.length === 15) {
      if (GSTIN_REGEX.test(v)) { setGstStateCode(v.substring(0, 2)); }
      else { setGstStateCode(''); setGstinError('Invalid GSTIN format'); }
    } else { setGstStateCode(''); }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Branch Details</h2>
        <p className="text-sm text-gray-500">Basic information about this branch.</p>
      </div>

      {/* Branch name + budget */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Branch Name *</label>
          <input value={data.branchName} onChange={e => set('branchName', e.target.value)}
            className={inp()} placeholder="e.g. Mumbai Branch" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Initial Budget (₹)</label>
          <input type="number" min="0" value={data.initialBudget}
            onChange={e => set('initialBudget', e.target.value)}
            className={inp()} placeholder="e.g. 500000" />
          <p className="text-xs text-gray-400 mt-1">Leave empty to allocate later</p>
        </div>
      </div>

      {/* Contact */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Contact Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Primary Contact *</label>
            <input value={data.primaryContact} onChange={e => set('primaryContact', e.target.value)}
              className={inp()} placeholder="Contact person name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
            <input type="tel" inputMode="numeric" maxLength={10} value={data.phone}
              onChange={e => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
              className={inp()} placeholder="10-digit number" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Alternate Phone</label>
            <input type="tel" inputMode="numeric" maxLength={10} value={data.alternatePhone}
              onChange={e => set('alternatePhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
              className={inp()} placeholder="10-digit number (optional)" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input type="email" value={data.email} onChange={e => set('email', e.target.value)}
              className={inp()} placeholder="branch@example.com" />
          </div>
        </div>
      </div>

      {/* GST */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">GST Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">GSTIN *</label>
            <input value={data.gstin} onChange={e => handleGstin(e.target.value)}
              maxLength={15} className={inp(gstinError)} placeholder="e.g. 27AAPFU0939F1ZV" />
            {gstinError && (
              <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {gstinError}
              </p>
            )}
            {gstStateCode && !gstinError && (
              <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> State Code: <strong>{gstStateCode}</strong>
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">GST Trade Name</label>
            <input value={data.gstTradeName} onChange={e => set('gstTradeName', e.target.value)}
              className={inp()} placeholder="Legal name as per GST (optional)" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PAN Number</label>
            <input value={data.panNumber} onChange={e => set('panNumber', e.target.value.toUpperCase())}
              maxLength={10} className={inp()} placeholder="AAAAA0000A" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Placeholder steps (to be replaced one by one) ────────────────────────────

// ─── Step 2: Address ─────────────────────────────────────────────────────────

function AddressBlock({
  label, values, onChange, errors,
}: {
  label: string;
  values: AddressData;
  onChange: (f: keyof AddressData, v: string) => void;
  errors: Partial<Record<keyof AddressData, string>>;
}) {
  return (
    <div className="space-y-3">
      {label && <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">{label}</h3>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 1 *</label>
        <input value={values.addressLine1} onChange={e => onChange('addressLine1', e.target.value)}
          className={inp(errors.addressLine1)} placeholder="Building / Street" />
        {errors.addressLine1 && <p className="text-xs text-red-600 mt-1">{errors.addressLine1}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Address Line 2</label>
        <input value={values.addressLine2} onChange={e => onChange('addressLine2', e.target.value)}
          className={inp()} placeholder="Area / Landmark (optional)" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
          <input value={values.city} onChange={e => onChange('city', e.target.value)}
            className={inp(errors.city)} placeholder="Mumbai" />
          {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
          <select value={values.state} onChange={e => onChange('state', e.target.value)}
            className={inp(errors.state)}>
            <option value="">Select state</option>
            {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          {errors.state && <p className="text-xs text-red-600 mt-1">{errors.state}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
          <input value={values.pincode} maxLength={6} inputMode="numeric"
            onChange={e => onChange('pincode', e.target.value.replace(/\D/g, ''))}
            className={inp(errors.pincode)} placeholder="400001" />
          {errors.pincode && <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>}
        </div>
      </div>
    </div>
  );
}

function StepAddress({
  billTo, shipTo, onBillTo, onShipTo,
}: {
  billTo: AddressData; shipTo: AddressData;
  onBillTo: (d: AddressData) => void; onShipTo: (d: AddressData) => void;
}) {
  const copyToShip = () => onShipTo({ ...billTo });

  const changeBill = (f: keyof AddressData, v: string) => onBillTo({ ...billTo, [f]: v });
  const changeShip = (f: keyof AddressData, v: string) => onShipTo({ ...shipTo, [f]: v });

  const emptyErrors: Partial<Record<keyof AddressData, string>> = {};

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Address Information</h2>
        <p className="text-sm text-gray-500">Enter billing and shipping address. Only one of each is allowed.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <AddressBlock label="Bill To Address" values={billTo} onChange={changeBill} errors={emptyErrors} />
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">Ship To Address</h3>
            <button type="button" onClick={copyToShip}
              className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 font-medium border border-primary-200 rounded-md px-2 py-1 hover:bg-primary-50 transition-colors">
              Same as Bill To
            </button>
          </div>
          <AddressBlock label="" values={shipTo} onChange={changeShip} errors={emptyErrors} />
        </div>
      </div>
    </div>
  );
}

// ─── Step 3: Location Setup ──────────────────────────────────────────────────

interface LocationData {
  name: string; street: string; city: string; state: string; pincode: string;
}

function StepLocation({
  branchName, location, onChange,
}: {
  branchName: string;
  location: LocationData | null;
  onChange: (l: LocationData | null) => void;
}) {
  const defaultName = branchName.trim() ? `${branchName.trim()} Branch` : '';
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<LocationData>({ name: '', street: '', city: '', state: '', pincode: '' });
  const [errors, setErrors] = useState<Partial<LocationData>>({});

  const setF = (f: keyof LocationData, v: string) => {
    setForm(prev => ({ ...prev, [f]: v }));
    setErrors(prev => ({ ...prev, [f]: undefined }));
  };

  const validate = (): boolean => {
    const e: Partial<LocationData> = {};
    if (!form.name.trim()) e.name = 'Location name is required';
    if (!form.street.trim()) e.street = 'Street is required';
    if (!form.city.trim()) e.city = 'City is required';
    if (!form.state.trim()) e.state = 'State is required';
    if (!PINCODE_REGEX.test(form.pincode)) e.pincode = 'Invalid 6-digit pincode';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onChange(form);
    setShowForm(false);
    setIsEditing(false);
  };

  const handleEdit = () => {
    if (location) { setForm(location); setIsEditing(true); setShowForm(true); }
  };

  const handleDelete = () => { onChange(null); setShowForm(false); setIsEditing(false); };

  const openAdd = () => {
    setForm({ name: defaultName, street: '', city: '', state: '', pincode: '' });
    setErrors({});
    setIsEditing(false);
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Location Setup</h2>
        <p className="text-sm text-gray-500">This is this branch's address. Only one location is allowed.</p>
      </div>

      {location && !showForm && (
        <div className="border border-primary-200 bg-primary-50 rounded-xl p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 p-2 bg-primary-100 rounded-lg">
                <svg className="h-4 w-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-gray-900">{location.name}</h3>
                  <span className="px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full font-medium">Branch Address</span>
                </div>
                <p className="text-sm text-gray-600">
                  {location.street}, {location.city}, {location.state} — {location.pincode}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleEdit} className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-primary-100 rounded-lg transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </button>
              <button onClick={handleDelete} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="border border-gray-200 rounded-xl p-6 bg-white shadow-sm space-y-4">
          <h3 className="text-base font-semibold text-gray-900">
            {isEditing ? 'Edit Branch Address' : 'Add Branch Address'}
          </h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Location Name *</label>
            <input value={form.name} onChange={e => setF('name', e.target.value)}
              className={inp(errors.name)} placeholder="e.g. Mumbai Branch" />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
            <input value={form.street} onChange={e => setF('street', e.target.value)}
              className={inp(errors.street)} placeholder="123 Business Street" />
            {errors.street && <p className="text-xs text-red-600 mt-1">{errors.street}</p>}
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
              <input value={form.city} onChange={e => setF('city', e.target.value)}
                className={inp(errors.city)} placeholder="Mumbai" />
              {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State *</label>
              <select value={form.state} onChange={e => setF('state', e.target.value)}
                className={inp(errors.state)}>
                <option value="">Select state</option>
                {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              {errors.state && <p className="text-xs text-red-600 mt-1">{errors.state}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pincode *</label>
              <input value={form.pincode} maxLength={6} inputMode="numeric"
                onChange={e => setF('pincode', e.target.value.replace(/\D/g, ''))}
                className={inp(errors.pincode)} placeholder="400001" />
              {errors.pincode && <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button onClick={handleSave} className="btn-primary text-sm">
              {isEditing ? 'Update Location' : 'Save Location'}
            </button>
            <button onClick={() => { setShowForm(false); setIsEditing(false); }} className="btn-secondary text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      {!location && !showForm && (
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors w-full justify-center text-sm font-medium">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          Add Branch Address
        </button>
      )}
    </div>
  );
}

// ─── Step 4: Users ──────────────────────────────────────────────────────────────

interface UserEntry {
  firstName: string; lastName: string; email: string;
  phone: string; password: string; role: 'branch_admin';
  locationAccess: string;
}

const emptyUser = (): UserEntry => ({
  firstName: '', lastName: '', email: '', phone: '', password: '', role: 'branch_admin', locationAccess: '',
});

function StepUsers({
  users, locationName, onChange,
}: {
  users: UserEntry[];
  locationName: string;
  onChange: (u: UserEntry[]) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(-1);
  const [form, setForm] = useState<UserEntry>(emptyUser());
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof UserEntry, string>>>({});

  const setF = (f: keyof UserEntry, v: string) => {
    setForm(prev => ({ ...prev, [f]: v }));
    setErrors(prev => ({ ...prev, [f]: undefined }));
  };

  const validate = (): boolean => {
    const e: Partial<Record<keyof UserEntry, string>> = {};
    if (!form.firstName.trim()) e.firstName = 'First name is required';
    if (!form.lastName.trim()) e.lastName = 'Last name is required';
    if (!form.email.trim() || !/^[^@]+@[^@]+\.[^@]+$/.test(form.email)) e.email = 'Valid email is required';
    if (form.phone.length !== 10) e.phone = 'Phone must be exactly 10 digits';
    const isNew = editingIndex < 0;
    const changingPw = isNew || showChangePassword;
    if (changingPw && form.password.length < 8) e.password = 'Password must be at least 8 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const entry: UserEntry = {
      ...form,
      locationAccess: locationName,
      password: (!showChangePassword && editingIndex >= 0) ? users[editingIndex].password : form.password,
    };
    if (editingIndex >= 0) {
      const updated = [...users];
      updated[editingIndex] = entry;
      onChange(updated);
    } else {
      onChange([...users, entry]);
    }
    setShowForm(false);
    setEditingIndex(-1);
    setShowChangePassword(false);
    setForm(emptyUser());
  };

  const handleEdit = (i: number) => {
    const u = users[i];
    setForm({ ...u, password: '' });
    setEditingIndex(i);
    setShowChangePassword(false);
    setErrors({});
    setShowForm(true);
  };

  const handleDelete = (i: number) => onChange(users.filter((_, idx) => idx !== i));

  const openAdd = () => {
    setForm(emptyUser());
    setEditingIndex(-1);
    setShowChangePassword(false);
    setErrors({});
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">User Creation</h2>
        <p className="text-sm text-gray-500">Users created here will have access to this branch location only.</p>
      </div>

      {locationName && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border border-blue-200 rounded-lg">
          <svg className="h-4 w-4 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
          <span className="text-sm text-blue-800">
            All users will be granted access to: <strong>{locationName}</strong>
          </span>
        </div>
      )}

      {/* User cards */}
      {users.length > 0 && (
        <div className="space-y-3">
          {users.map((u, i) => (
            <div key={i} className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3 bg-white">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-full">
                  <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 text-sm">{u.firstName} {u.lastName}</span>
                    <span className="px-2 py-0.5 text-xs rounded-full font-medium bg-blue-100 text-blue-700">Branch Admin</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                  {u.locationAccess && (
                    <p className="text-xs text-gray-400 mt-0.5">Location access: {u.locationAccess}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(i)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button onClick={() => handleDelete(i)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form */}
      {showForm ? (
        <div className="border border-gray-200 rounded-xl p-6 bg-white shadow-sm space-y-4">
          <h3 className="text-base font-semibold text-gray-900">
            {editingIndex >= 0 ? 'Edit User' : 'Add New User'}
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name *</label>
              <input value={form.firstName} onChange={e => setF('firstName', e.target.value)}
                className={inp(errors.firstName)} placeholder="John" />
              {errors.firstName && <p className="text-xs text-red-600 mt-1">{errors.firstName}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name *</label>
              <input value={form.lastName} onChange={e => setF('lastName', e.target.value)}
                className={inp(errors.lastName)} placeholder="Doe" />
              {errors.lastName && <p className="text-xs text-red-600 mt-1">{errors.lastName}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input type="email" value={form.email}
                onChange={e => setF('email', e.target.value)}
                disabled={editingIndex >= 0}
                className={inp(errors.email) + (editingIndex >= 0 ? ' opacity-60 cursor-not-allowed' : '')}
                placeholder="john@company.com" />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
              <input type="tel" inputMode="numeric" maxLength={10} value={form.phone}
                onChange={e => setF('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                className={inp(errors.phone)} placeholder="10-digit number" />
              {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
            </div>
          </div>

          {/* Password */}
          {editingIndex >= 0 && !showChangePassword ? (
            <div className="flex items-center justify-between px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-700">Password</p>
                <p className="text-xs text-gray-400">Already set</p>
              </div>
              <button type="button" onClick={() => setShowChangePassword(true)}
                className="text-xs font-semibold text-primary-600 hover:text-primary-800 border border-primary-200 hover:border-primary-400 bg-white px-3 py-1.5 rounded-lg transition-colors">
                Change Password
              </button>
            </div>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-700">
                  {editingIndex >= 0 ? 'New Password' : 'Password *'}
                </label>
                {editingIndex >= 0 && (
                  <button type="button" onClick={() => { setShowChangePassword(false); setF('password', ''); }}
                    className="text-xs text-gray-400 hover:text-gray-600">Cancel change</button>
                )}
              </div>
              <input type="password" autoComplete="new-password" value={form.password}
                onChange={e => setF('password', e.target.value)}
                className={inp(errors.password)} placeholder="Min 8 characters" />
              {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password}</p>}
            </div>
          )}

          {/* Role — fixed */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <div className="flex items-center gap-2 px-3 py-2.5 border border-gray-200 rounded-lg bg-gray-50">
              <svg className="h-4 w-4 text-violet-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
              <span className="text-sm text-gray-700 font-medium">Branch Admin — View and place orders</span>
            </div>
          </div>

          {/* Location access info */}
          {locationName && (
            <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-xs text-gray-600">
                <span className="font-medium">Location access (auto-assigned):</span> {locationName}
              </p>
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button onClick={handleSave} className="btn-primary text-sm">
              {editingIndex >= 0 ? 'Update User' : 'Add User'}
            </button>
            <button onClick={() => { setShowForm(false); setEditingIndex(-1); setShowChangePassword(false); setForm(emptyUser()); }}
              className="btn-secondary text-sm">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-colors w-full justify-center text-sm font-medium">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add User
        </button>
      )}
    </div>
  );
}

// ─── Step 5: Documents ──────────────────────────────────────────────────────────

const DOC_TYPES = [
  { key: 'gst_certificate', label: 'GST Certificate', required: true },
  { key: 'pan_card', label: 'PAN Card', required: true },
  { key: 'agreement', label: 'Agreement / Contract', required: false },
];

function StepDocuments({
  savedBranchId, documents, onChange,
}: {
  savedBranchId: string | null;
  documents: any[];
  onChange: (d: any[]) => void;
}) {
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [uploadError, setUploadError] = useState<Record<string, string>>({});

  const handleFile = async (type: string, file: File) => {
    setUploadError(prev => ({ ...prev, [type]: '' }));
    if (savedBranchId) {
      setUploading(prev => ({ ...prev, [type]: true }));
      try {
        const fd = new FormData();
        fd.append('document', file);
        fd.append('documentType', type);
        const res = await api.post(`/branches/${savedBranchId}/documents`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        const doc = res.data?.document;
        onChange([...documents.filter(d => d.type !== type),
          { type, fileName: doc?.fileName || file.name, filePath: doc?.filePath || '', uploadedAt: new Date().toISOString() }]);
      } catch (err: any) {
        setUploadError(prev => ({ ...prev, [type]: err.response?.data?.error || 'Upload failed. Please try again.' }));
      } finally {
        setUploading(prev => ({ ...prev, [type]: false }));
      }
    } else {
      onChange([...documents.filter(d => d.type !== type),
        { type, fileName: file.name, file, uploadedAt: new Date().toISOString() }]);
    }
  };

  const remove = (type: string) => {
    onChange(documents.filter(d => d.type !== type));
    setUploadError(prev => ({ ...prev, [type]: '' }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Document Upload</h2>
        <p className="text-sm text-gray-500">Upload required business documents. Accepted: PDF, JPG, PNG (max 10MB each).</p>
      </div>

      <div className="space-y-4">
        {DOC_TYPES.map(dt => {
          const existing = documents.find(d => d.type === dt.key);
          const isUploading = uploading[dt.key];
          const err = uploadError[dt.key];
          return (
            <div key={dt.key} className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <span className="text-sm font-medium text-gray-800">
                    {dt.label}{dt.required && <span className="text-red-500 ml-1">*</span>}
                  </span>
                </div>
                {existing && !isUploading && (
                  <button onClick={() => remove(dt.key)} className="p-1 text-gray-400 hover:text-red-600 rounded transition-colors">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                )}
              </div>
              <div className="p-4">
                {isUploading ? (
                  <div className="flex items-center gap-3 py-2">
                    <svg className="h-5 w-5 text-primary-600 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                    <span className="text-sm text-gray-600">Uploading...</span>
                  </div>
                ) : existing ? (
                  <div className="flex items-center gap-3">
                    <svg className="h-5 w-5 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{existing.fileName}</p>
                      <p className="text-xs text-green-600">Uploaded successfully</p>
                    </div>
                  </div>
                ) : (
                  <label htmlFor={`doc-${dt.key}`}
                    className="flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 hover:bg-primary-50 transition-colors">
                    <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                    <div className="text-center">
                      <p className="text-sm text-gray-600 font-medium">Click to upload</p>
                      <p className="text-xs text-gray-400">PDF, JPG, PNG up to 10MB</p>
                    </div>
                    <input id={`doc-${dt.key}`} type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden"
                      onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(dt.key, f); e.target.value = ''; }} />
                  </label>
                )}
                {err && <p className="text-xs text-red-600 mt-2">{err}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {!savedBranchId && (
        <div className="flex items-start gap-2 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl">
          <span className="text-amber-600 text-sm shrink-0">ℹ</span>
          <p className="text-sm text-amber-800">
            Documents will be uploaded after the branch is saved. You can also upload them later from the branch profile.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Step 6: Settings ──────────────────────────────────────────────────────────

function StepSettings({
  settings, onChange,
}: {
  settings: BranchData['settings'];
  onChange: (s: BranchData['settings']) => void;
}) {
  const toggleMode = (mode: string, checked: boolean) => {
    const modes = checked
      ? [...settings.accessModes, mode]
      : settings.accessModes.filter(m => m !== mode);
    onChange({ ...settings, accessModes: modes });
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Settings Configuration</h2>
        <p className="text-sm text-gray-500">Configure access and payment preferences for this branch.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Access Modes */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <label className="block text-sm font-semibold text-gray-800 mb-3">Access Modes *</label>
          <div className="space-y-3">
            {(['web', 'mobile'] as const).map(mode => (
              <label key={mode} className="flex items-center gap-3 cursor-pointer group">
                <input type="checkbox"
                  checked={settings.accessModes.includes(mode)}
                  onChange={e => toggleMode(mode, e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
                <div>
                  <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">
                    {mode === 'web' ? 'Web Portal' : 'Mobile App'}
                  </span>
                  <p className="text-xs text-gray-400">
                    {mode === 'web' ? 'Access via browser' : 'Access via mobile application'}
                  </p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Payment Terms */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
          <label className="block text-sm font-semibold text-gray-800 mb-3">Payment Terms *</label>
          <select value={settings.paymentTerms}
            onChange={e => onChange({ ...settings, paymentTerms: e.target.value })}
            className={inp()}>
            <option value="advance">Advance Payment</option>
            <option value="net_15">Net 15 Days</option>
            <option value="net_30">Net 30 Days</option>
            <option value="net_45">Net 45 Days</option>
          </select>
          <p className="text-xs text-gray-400 mt-2">Payment due period after invoice generation.</p>
        </div>
      </div>

      {/* Order approval — always on */}
      <div className="flex items-start gap-3 px-4 py-3 bg-green-50 border border-green-200 rounded-xl">
        <div className="mt-0.5 w-4 h-4 rounded-full bg-green-500 flex items-center justify-center shrink-0">
          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <p className="text-sm font-medium text-green-800">Order Approval is enabled</p>
          <p className="text-xs text-green-600 mt-0.5">All orders placed by this branch will require approval before processing.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CreateBranchPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<BranchData>(initialData());
  const [stepError, setStepError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedBranchId, setSavedBranchId] = useState<string | null>(null);

  const update = <K extends keyof BranchData>(key: K, val: BranchData[K]) =>
    setData(prev => ({ ...prev, [key]: val }));

  // ── Validation per step ──
  const validateStep = (): string => {
    if (currentStep === 1) {
      const d = data.details;
      if (!d.branchName.trim()) return 'Branch name is required';
      if (!d.primaryContact.trim()) return 'Primary contact is required';
      if (!d.email.trim()) return 'Email is required';
      if (d.phone.length !== 10) return 'Phone must be exactly 10 digits';
      if (!d.gstin) return 'GSTIN is required';
      if (!GSTIN_REGEX.test(d.gstin)) return 'Invalid GSTIN format';
    }
    if (currentStep === 2) {
      const bt = data.billToAddress;
      const st = data.shipToAddress;
      if (!bt.addressLine1.trim()) return 'Bill To: Address line 1 is required';
      if (!bt.city.trim()) return 'Bill To: City is required';
      if (!bt.state.trim()) return 'Bill To: State is required';
      if (!PINCODE_REGEX.test(bt.pincode)) return 'Bill To: Invalid 6-digit pincode';
      if (!st.addressLine1.trim()) return 'Ship To: Address line 1 is required';
      if (!st.city.trim()) return 'Ship To: City is required';
      if (!st.state.trim()) return 'Ship To: State is required';
      if (!PINCODE_REGEX.test(st.pincode)) return 'Ship To: Invalid 6-digit pincode';
    }
    return '';
  };

  // ── Build API payload ──
  const buildPayload = () => ({
    branchName: data.details.branchName,
    contactDetails: {
      primaryContact: data.details.primaryContact,
      email: data.details.email,
      phone: data.details.phone,
      alternatePhone: data.details.alternatePhone || undefined,
    },
    gstin: data.details.gstin || undefined,
    gstNumber: data.details.gstin || undefined,
    gstTradeName: data.details.gstTradeName || undefined,
    panNumber: data.details.panNumber || undefined,
    billToAddress: data.billToAddress,
    shipToAddress: data.shipToAddress,
    addresses: {
      billing: {
        street: data.billToAddress.addressLine1,
        city: data.billToAddress.city,
        state: data.billToAddress.state,
        pincode: data.billToAddress.pincode,
        country: data.billToAddress.country,
      },
    },
    locations: data.location ? [{
      name: data.location.name,
      type: 'office',
      address: {
        street: data.location.street,
        city: data.location.city,
        state: data.location.state,
        pincode: data.location.pincode,
      },
      isActive: true,
    }] : [],
    users: data.users,
    settings: { ...data.settings, approvalRequired: true },
    initialBudget: data.details.initialBudget ? Number(data.details.initialBudget) : 0,
  });

  // ── Persist to backend silently ──
  const persist = async (): Promise<boolean> => {
    if (!data.details.branchName.trim()) return true; // nothing to save yet
    try {
      if (savedBranchId) {
        await branchService.updateBranch(savedBranchId, buildPayload());
      } else {
        const res = await branchService.createBranch(user?.customerId || '', buildPayload());
        const id = res?.branch?._id;
        if (id) setSavedBranchId(id);
      }
      return true;
    } catch { return false; }
  };

  // ── Per-step save button ──
  const handleStepSave = async () => {
    const err = validateStep();
    if (err) { setStepError(err); return; }
    setStepError('');
    setIsSaving(true);
    const ok = await persist();
    setIsSaving(false);
    if (!ok) setStepError('Failed to save. Please try again.');
  };

  const handleNext = async () => {
    const err = validateStep();
    if (err) { setStepError(err); return; }
    setStepError('');
    setIsSaving(true);
    const ok = await persist();
    setIsSaving(false);
    if (!ok) { setStepError('Failed to save. Please try again.'); return; }
    if (currentStep < STEPS.length) setCurrentStep(s => s + 1);
  };

  const handlePrevious = async () => {
    setStepError('');
    if (data.details.branchName.trim()) {
      await persist();
    }
    if (currentStep > 1) setCurrentStep(s => s - 1);
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      if (savedBranchId) {
        await branchService.updateBranch(savedBranchId, buildPayload());
      } else {
        await branchService.createBranch(user?.customerId || '', buildPayload());
      }
      navigate('/branches');
    } catch (err: any) {
      setStepError(err.response?.data?.error || 'Failed to create branch');
    } finally {
      setIsSaving(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1: return <StepBranchDetails data={data.details} onChange={d => update('details', d)} />;
      case 2: return <StepAddress billTo={data.billToAddress} shipTo={data.shipToAddress} onBillTo={d => update('billToAddress', d)} onShipTo={d => update('shipToAddress', d)} />;
      case 3: return <StepLocation branchName={data.details.branchName} location={data.location} onChange={l => update('location', l)} />;
      case 4: return <StepUsers users={data.users} locationName={data.location?.name || ''} onChange={u => update('users', u)} />;
      case 5: return <StepDocuments savedBranchId={savedBranchId} documents={data.documents} onChange={d => update('documents', d)} />;
      case 6: return <StepSettings settings={data.settings} onChange={s => update('settings', s)} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto py-6 px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-6">
          <button onClick={() => navigate('/branches')}
            className="flex items-center text-sm text-gray-500 hover:text-gray-800 mb-3 transition-colors">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Branches
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Create New Branch</h1>
          {savedBranchId && (
            <p className="text-xs text-green-600 mt-1">Draft saved — navigate between steps freely.</p>
          )}
        </div>

        {/* Stepper */}
        <div className="mb-6 bg-white border border-gray-200 rounded-xl px-6 py-4 shadow-sm">
          <div className="flex items-center">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={async () => {
                    setStepError('');
                    if (data.details.branchName.trim()) await persist();
                    setCurrentStep(step.id);
                  }}
                  className="flex items-center gap-2 group"
                >
                  <div className={`flex items-center justify-center w-7 h-7 rounded-full border-2 transition-all text-xs font-semibold ${
                    currentStep > step.id
                      ? 'bg-green-500 border-green-500 text-white'
                      : currentStep === step.id
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white border-gray-300 text-gray-400 group-hover:border-gray-400'
                  }`}>
                    {currentStep > step.id ? <Check className="h-3.5 w-3.5" /> : step.id}
                  </div>
                  <span className={`text-xs font-medium hidden sm:block ${
                    currentStep === step.id ? 'text-primary-700'
                    : currentStep > step.id ? 'text-green-700'
                    : 'text-gray-400'
                  }`}>
                    {step.name}
                  </span>
                </button>
                {index < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-3 ${currentStep > step.id ? 'bg-green-400' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step error */}
        {stepError && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {stepError}
          </div>
        )}

        {/* Step content */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-8 mb-5 min-h-[500px]">
          {renderStep()}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button onClick={handlePrevious} disabled={currentStep === 1}
            className="btn-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 text-sm">
            <ArrowLeft className="h-4 w-4" /> Previous
          </button>

          <div className="flex items-center gap-3">
            {/* Per-step save */}
            <button onClick={handleStepSave} disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors">
              <Save className="h-4 w-4" />
              {isSaving ? 'Saving...' : 'Save'}
            </button>

            {currentStep === STEPS.length ? (
              <button onClick={handleFinish} disabled={isSaving}
                className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                <Check className="h-4 w-4" />
                {isSaving ? 'Creating...' : 'Create Branch'}
              </button>
            ) : (
              <button onClick={handleNext} disabled={isSaving}
                className="btn-primary flex items-center gap-2 text-sm disabled:opacity-50">
                Next <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
