import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import api from '@/services/api'

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
  'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
  'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
  'Uttarakhand','West Bengal','Andaman and Nicobar Islands','Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu','Delhi','Jammu and Kashmir',
  'Ladakh','Lakshadweep','Puducherry',
];

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export default function MyVendorEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    companyName: '',
    gstNumber: '',
    panNumber: '',
    contactDetails: { primaryContact: '', email: '', phone: '', alternatePhone: '' },
    addresses: {
      registered: { street: '', city: '', state: '', pincode: '', country: 'India' },
      warehouse:  { street: '', city: '', state: '', pincode: '', country: 'India' },
    },
    settings: { isActive: true, portalAccess: false, paymentTerms: 'net_30' },
  })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/client-vendor/vendor/${id}`)
        const v = res.data.data
        setForm({
          companyName: v.companyName || '',
          gstNumber: v.gstin || '',
          panNumber: v.pan || '',
          contactDetails: {
            primaryContact: v.contactPerson?.name || '',
            email: v.contactPerson?.email || '',
            phone: v.contactPerson?.phone || '',
            alternatePhone: v.secondaryContact?.phone || '',
          },
          addresses: {
            registered: { street: v.address?.addressLine1 || '', city: v.address?.city || '', state: v.address?.state || '', pincode: v.address?.pincode || '', country: v.address?.country || 'India' },
            warehouse:  { street: v.warehouseAddress?.addressLine1 || '', city: v.warehouseAddress?.city || '', state: v.warehouseAddress?.state || '', pincode: v.warehouseAddress?.pincode || '', country: v.warehouseAddress?.country || 'India' },
          },
          settings: {
            isActive: v.isActive ?? true,
            portalAccess: v.portalAccess ?? false,
            paymentTerms: v.paymentTerms || 'net_30',
          },
        })
      } catch (e: any) {
        setError(e.response?.data?.error || 'Failed to load vendor')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const set = (path: string, value: any) => {
    setForm(prev => {
      const next = structuredClone(prev) as any
      const keys = path.split('.')
      let obj = next
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]]
      obj[keys[keys.length - 1]] = value
      return next
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    // Validations
    if (form.gstNumber && !GST_REGEX.test(form.gstNumber.toUpperCase())) { setError('Invalid GST format (e.g. 22AAAAA0000A1Z5)'); setSaving(false); return }
    if (form.panNumber && !PAN_REGEX.test(form.panNumber.toUpperCase())) { setError('Invalid PAN format (e.g. AAAAA0000A)'); setSaving(false); return }
    if (form.contactDetails.phone && !/^[0-9]{10}$/.test(form.contactDetails.phone)) { setError('Phone must be exactly 10 digits'); setSaving(false); return }
    if (form.contactDetails.alternatePhone && !/^[0-9]{10}$/.test(form.contactDetails.alternatePhone)) { setError('Alternate phone must be exactly 10 digits'); setSaving(false); return }
    if (form.contactDetails.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactDetails.email)) { setError('Invalid email format'); setSaving(false); return }
    if (form.addresses.registered.pincode && !PINCODE_REGEX.test(form.addresses.registered.pincode)) { setError('Registered pincode must be a valid 6-digit number'); setSaving(false); return }
    if (form.addresses.warehouse.pincode && !PINCODE_REGEX.test(form.addresses.warehouse.pincode)) { setError('Warehouse pincode must be a valid 6-digit number'); setSaving(false); return }
    try {
      await api.put(`/client-vendor/${id}`, form)
      setSuccess('Vendor updated successfully')
    } catch (e: any) {
      setError(e.response?.data?.error || 'Failed to update vendor')
    } finally {
      setSaving(false)
    }
  }

  const inputCls = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400'
  const labelCls = 'block text-sm font-medium text-slate-700 mb-1'

  if (loading) return (
    <>
<div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>
    </>
  )

  return (
    <>
<div className="space-y-6">
        <button onClick={() => navigate('/my-vendors')} className="flex items-center text-slate-600 hover:text-slate-900 text-sm">
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to My Vendors
        </button>

        <h1 className="text-2xl font-bold text-slate-900">Edit Vendor</h1>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}
        {success && <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">{success}</div>}

        <form onSubmit={handleSave} className="space-y-6">

          {/* Company Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Company Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Company Name *</label>
                <input required value={form.companyName} onChange={e => set('companyName', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>GST Number</label>
                <input value={form.gstNumber} onChange={e => set('gstNumber', e.target.value.toUpperCase())} className={`${inputCls} uppercase`} placeholder="22AAAAA0000A1Z5" />
              </div>
              <div>
                <label className={labelCls}>PAN Number</label>
                <input value={form.panNumber} onChange={e => set('panNumber', e.target.value.toUpperCase())} className={`${inputCls} uppercase`} placeholder="AAAAA0000A" maxLength={10} />
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Contact Name *</label>
                <input required value={form.contactDetails.primaryContact} onChange={e => set('contactDetails.primaryContact', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Phone *</label>
                <input required value={form.contactDetails.phone}
                  onChange={e => set('contactDetails.phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  maxLength={10} inputMode="numeric" className={inputCls} placeholder="10-digit number" />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" value={form.contactDetails.email} onChange={e => set('contactDetails.email', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Alternate Phone</label>
                <input value={form.contactDetails.alternatePhone}
                  onChange={e => set('contactDetails.alternatePhone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  maxLength={10} inputMode="numeric" className={inputCls} placeholder="10-digit number" />
              </div>
            </div>
          </div>

          {/* Registered Address */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Registered Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Street</label>
                <input value={form.addresses.registered.street} onChange={e => set('addresses.registered.street', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input value={form.addresses.registered.city} onChange={e => set('addresses.registered.city', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>State</label>
                <select value={form.addresses.registered.state} onChange={e => set('addresses.registered.state', e.target.value)} className={inputCls}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Pincode</label>
                <input value={form.addresses.registered.pincode}
                  onChange={e => set('addresses.registered.pincode', e.target.value.replace(/\D/g, ''))}
                  maxLength={6} inputMode="numeric" className={inputCls} placeholder="400001" />
              </div>
            </div>
          </div>

          {/* Warehouse Address */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-semibold text-slate-900">Warehouse Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Street</label>
                <input value={form.addresses.warehouse.street} onChange={e => set('addresses.warehouse.street', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input value={form.addresses.warehouse.city} onChange={e => set('addresses.warehouse.city', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>State</label>
                <select value={form.addresses.warehouse.state} onChange={e => set('addresses.warehouse.state', e.target.value)} className={inputCls}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Pincode</label>
                <input value={form.addresses.warehouse.pincode}
                  onChange={e => set('addresses.warehouse.pincode', e.target.value.replace(/\D/g, ''))}
                  maxLength={6} inputMode="numeric" className={inputCls} placeholder="400001" />
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-semibold text-slate-900">Settings</h2>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.settings.isActive} onChange={e => set('settings.isActive', e.target.checked)} className="rounded border-slate-300" />
              <span className="text-sm text-slate-700">Vendor is active</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.settings.portalAccess} onChange={e => set('settings.portalAccess', e.target.checked)} className="rounded border-slate-300" />
              <span className="text-sm text-slate-700">Enable vendor portal access</span>
            </label>
            <div>
              <label className={labelCls}>Payment Terms</label>
              <select value={form.settings.paymentTerms} onChange={e => set('settings.paymentTerms', e.target.value)} className={inputCls}>
                {['net_15', 'net_30', 'net_45', 'advance'].map(t => <option key={t} value={t}>{t.replace('_', ' ').toUpperCase()}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate('/my-vendors')} className="border border-slate-200 text-slate-700 px-5 py-2 rounded-lg text-sm hover:bg-slate-50">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg text-sm disabled:opacity-50">
              <Save className="w-4 h-4" />
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
