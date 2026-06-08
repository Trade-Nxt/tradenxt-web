import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { branchService } from '@/services/branchService';
import Header from '@/components/Header';
import { ArrowLeft, CheckCircle, AlertCircle, Info } from 'lucide-react';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

interface AddressForm {
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

const emptyAddress = (): AddressForm => ({
  addressLine1: '', addressLine2: '', city: '', state: '', pincode: '', country: 'India'
});

const inputClass = (err?: string) =>
  `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition-colors ${
    err ? 'border-red-400 bg-red-50 focus:ring-red-200' : 'border-slate-300 focus:ring-primary/30 focus:border-primary'
  }`;

function AddressFields({
  prefix, values, onChange, errors, disabled = false
}: {
  prefix: string;
  values: AddressForm;
  onChange: (field: keyof AddressForm, val: string) => void;
  errors: Partial<Record<keyof AddressForm, string>>;
  disabled?: boolean;
}) {
  return (
    <div className={`space-y-4 ${disabled ? 'opacity-60 pointer-events-none' : ''}`}>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Address Line 1 <span className="text-red-500">*</span>
        </label>
        <input type="text" value={values.addressLine1}
          onChange={e => onChange('addressLine1', e.target.value)}
          placeholder="Building, Street" className={inputClass(errors.addressLine1)} />
        {errors.addressLine1 && <p className="text-xs text-red-500 mt-1">{errors.addressLine1}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Address Line 2</label>
        <input type="text" value={values.addressLine2}
          onChange={e => onChange('addressLine2', e.target.value)}
          placeholder="Area, Landmark (optional)" className={inputClass()} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">City <span className="text-red-500">*</span></label>
          <input type="text" value={values.city}
            onChange={e => onChange('city', e.target.value)}
            placeholder="City" className={inputClass(errors.city)} />
          {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">State <span className="text-red-500">*</span></label>
          <input type="text" value={values.state}
            onChange={e => onChange('state', e.target.value)}
            placeholder="State" className={inputClass(errors.state)} />
          {errors.state && <p className="text-xs text-red-500 mt-1">{errors.state}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Pincode <span className="text-red-500">*</span></label>
          <input type="text" value={values.pincode} maxLength={6}
            onChange={e => onChange('pincode', e.target.value.replace(/\D/g, ''))}
            placeholder="6-digit pincode" className={inputClass(errors.pincode)} />
          {errors.pincode && <p className="text-xs text-red-500 mt-1">{errors.pincode}</p>}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
        <input type="text" value={values.country}
          onChange={e => onChange('country', e.target.value)}
          className={inputClass()} />
      </div>
    </div>
  );
}

export default function CreateBranchPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sameAsBilling, setSameAsBilling] = useState(false);

  const [form, setForm] = useState({
    branchName: '',
    primaryContact: '',
    email: '',
    phone: '',
    initialBudget: '',
    gstin: '',
    gstTradeName: '',
  });
  const [gstinError, setGstinError]     = useState('');
  const [gstStateCode, setGstStateCode] = useState('');
  const [billTo, setBillTo]             = useState<AddressForm>(emptyAddress());
  const [shipTo, setShipTo]             = useState<AddressForm>(emptyAddress());
  const [billToErrors, setBillToErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});
  const [shipToErrors, setShipToErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});

  // Sync ship-to from bill-to when checkbox is on
  useEffect(() => {
    if (sameAsBilling) setShipTo({ ...billTo });
  }, [sameAsBilling, billTo]);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleGstinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.toUpperCase().replace(/\s/g, '');
    setForm(prev => ({ ...prev, gstin: val }));
    setGstinError('');
    if (val.length === 15) {
      if (GSTIN_REGEX.test(val)) {
        setGstStateCode(val.substring(0, 2));
        setGstinError('');
      } else {
        setGstStateCode('');
        setGstinError('Invalid GSTIN format');
      }
    } else {
      setGstStateCode('');
    }
  };

  const handleBillToChange = (field: keyof AddressForm, val: string) => {
    setBillTo(prev => ({ ...prev, [field]: val }));
    setBillToErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const handleShipToChange = (field: keyof AddressForm, val: string) => {
    setShipTo(prev => ({ ...prev, [field]: val }));
    setShipToErrors(prev => ({ ...prev, [field]: undefined }));
  };

  const validateAddress = (addr: AddressForm, setErrors: (e: any) => void): boolean => {
    const e: Partial<Record<keyof AddressForm, string>> = {};
    if (!addr.addressLine1.trim()) e.addressLine1 = 'Address line 1 is required';
    if (!addr.city.trim())         e.city         = 'City is required';
    if (!addr.state.trim())        e.state        = 'State is required';
    if (!PINCODE_REGEX.test(addr.pincode)) e.pincode = 'Invalid 6-digit pincode';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate GSTIN (required)
    if (!form.gstin) {
      setGstinError('GSTIN is required');
      return;
    }
    if (!GSTIN_REGEX.test(form.gstin)) {
      setGstinError('Invalid GSTIN format');
      return;
    }

    // Validate addresses
    const billOk = validateAddress(billTo, setBillToErrors);
    const shipOk = validateAddress(sameAsBilling ? billTo : shipTo, setShipToErrors);
    if (!billOk || !shipOk) return;

    setLoading(true);
    try {
      const branchData = {
        branchName: form.branchName,
        contactDetails: {
          primaryContact: form.primaryContact,
          email: form.email,
          phone: form.phone,
        },
        addresses: {
          billing: {
            street: billTo.addressLine1,
            city: billTo.city,
            state: billTo.state,
            pincode: billTo.pincode,
            country: billTo.country,
          },
        },
        gstin:         form.gstin || undefined,
        gstTradeName:  form.gstTradeName || undefined,
        billToAddress: billTo,
        shipToAddress: sameAsBilling ? billTo : shipTo,
        initialBudget: form.initialBudget ? Number(form.initialBudget) : 0,
      };

      await branchService.createBranch(user?.customerId || '', branchData);
      navigate('/branches');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create branch');
    } finally {
      setLoading(false);
    }
  };

  const sectionClass = 'bg-white border border-slate-200 rounded-xl p-6 space-y-4';
  const sectionTitle = 'text-base font-semibold text-slate-800 mb-1';
  const sectionSub   = 'text-xs text-slate-400 mb-4';

  return (
    <>
      <Header />
      <div className="min-h-screen py-8" style={{ background: 'linear-gradient(160deg,hsl(220,28%,95%) 0%,hsl(240,22%,96%) 100%)' }}>
        <div className="max-w-3xl mx-auto px-6 space-y-6">
          <button onClick={() => navigate('/branches')}
            className="flex items-center gap-2 text-primary hover:text-primary-700 transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Branches
          </button>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">Create New Branch</h1>
            <p className="text-slate-500 text-sm mt-1">Fill in all details to set up a new branch</p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* ── Branch Information ── */}
            <div className={sectionClass}>
              <div>
                <h2 className={sectionTitle}>Branch Information</h2>
                <p className={sectionSub}>Basic details about this branch</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Branch Name <span className="text-red-500">*</span>
                  </label>
                  <input type="text" name="branchName" value={form.branchName}
                    onChange={handleFormChange} required
                    placeholder="e.g. Mumbai Branch"
                    className={inputClass()} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Initial Budget (₹)</label>
                  <input type="number" name="initialBudget" value={form.initialBudget}
                    onChange={handleFormChange} min="0"
                    placeholder="e.g. 500000"
                    className={inputClass()} />
                  <p className="text-xs text-slate-400 mt-1">Leave empty to allocate budget later</p>
                </div>
              </div>
            </div>

            {/* ── Contact Details ── */}
            <div className={sectionClass}>
              <div>
                <h2 className={sectionTitle}>Contact Details</h2>
                <p className={sectionSub}>Primary contact for this branch</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Primary Contact <span className="text-red-500">*</span>
                  </label>
                  <input type="text" name="primaryContact" value={form.primaryContact}
                    onChange={handleFormChange} required
                    placeholder="Contact person name" className={inputClass()} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Phone <span className="text-red-500">*</span>
                  </label>
                  <input type="tel" name="phone" value={form.phone}
                    onChange={handleFormChange} required
                    placeholder="10-digit phone" className={inputClass()} />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input type="email" name="email" value={form.email}
                    onChange={handleFormChange} required
                    placeholder="branch@example.com" className={inputClass()} />
                </div>
              </div>
            </div>

            {/* ── GST Details ── */}
            <div className={sectionClass}>
              <div>
                <h2 className={sectionTitle}>GST Details</h2>
                <p className={sectionSub}>Branch-specific GST registration information</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">GSTIN <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={form.gstin}
                    onChange={handleGstinChange}
                    required
                    maxLength={15}
                    placeholder="e.g. 27AAPFU0939F1ZV"
                    className={inputClass(gstinError)}
                  />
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
                  <p className="text-xs text-slate-400 mt-1">15-character GSTIN — state code auto-extracted</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">GST Trade Name</label>
                  <input type="text" name="gstTradeName" value={form.gstTradeName}
                    onChange={handleFormChange}
                    placeholder="Legal name as per GST registration (optional)"
                    className={inputClass()} />
                </div>
              </div>
            </div>

            {/* ── Bill To Address ── */}
            <div className={sectionClass}>
              <div>
                <h2 className={sectionTitle}>Bill To Address</h2>
                <p className={sectionSub}>Official registered address used on invoices — cannot be overridden by branch users</p>
              </div>
              <AddressFields
                prefix="bill"
                values={billTo}
                onChange={handleBillToChange}
                errors={billToErrors}
              />
            </div>

            {/* ── Ship To Address ── */}
            <div className={sectionClass}>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className={sectionTitle}>Ship To Address</h2>
                  <p className={sectionSub}>Default delivery address pre-filled on every order from this branch</p>
                </div>
                <label className="flex items-center gap-2 cursor-pointer flex-shrink-0 mt-1">
                  <input
                    type="checkbox"
                    checked={sameAsBilling}
                    onChange={e => setSameAsBilling(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary/30"
                  />
                  <span className="text-sm text-slate-600 font-medium whitespace-nowrap">Same as Bill To</span>
                </label>
              </div>
              {sameAsBilling && (
                <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mb-2">
                  <Info className="w-3.5 h-3.5 text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-600">Ship To address is copied from Bill To and updates automatically.</p>
                </div>
              )}
              <AddressFields
                prefix="ship"
                values={sameAsBilling ? billTo : shipTo}
                onChange={handleShipToChange}
                errors={sameAsBilling ? {} : shipToErrors}
                disabled={sameAsBilling}
              />
            </div>

            {/* ── Actions ── */}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => navigate('/branches')} disabled={loading}
                className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold h-12 rounded-xl transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 gradient-brand text-white font-semibold h-12 rounded-xl shadow-brand hover:opacity-90 transition-all disabled:opacity-50">
                {loading ? 'Creating…' : 'Create Branch'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
