import { useEffect, useState } from 'react'
import { Plus, Search, Building2, KeyRound, Edit, GitMerge, Trash2, Settings, Pencil, Check, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

interface BYVVendor {
  _id: string
  vendorCode: string
  companyName: string
  contactPerson: { name: string; email: string; phone: string }
  address: { city: string; state: string }
  status: string
  isActive: boolean
  portalAccess: boolean
  credentialsPending?: boolean
  vendorUsername?: string
}

const PAYMENT_OPTIONS = [
  { value: 'Immediate', label: 'Immediate Payment' },
  { value: 'Net 15', label: 'NET 15' },
  { value: 'Net 30', label: 'NET 30' },
  { value: 'Net 45', label: 'NET 45' },
  { value: 'Net 60', label: 'NET 60' },
]

function InvoiceSettingsSection({ vendors }: { vendors: BYVVendor[] }) {
  const [settings, setSettings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVendor, setSelectedVendor] = useState('')
  const [selectedTerms, setSelectedTerms] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTerms, setEditTerms] = useState('')

  const fetchSettings = async () => {
    try {
      const res = await api.get('/client-vendor/invoice-settings')
      setSettings(res.data.data || [])
    } catch { /* */ }
    setLoading(false)
  }

  useEffect(() => { fetchSettings() }, [])

  const handleSave = async () => {
    if (!selectedVendor || !selectedTerms) return
    setSaving(true)
    try {
      await api.post('/client-vendor/invoice-settings', { vendorId: selectedVendor, paymentTerms: selectedTerms })
      await fetchSettings()
      setSelectedVendor('')
      setSelectedTerms('')
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to save')
    }
    setSaving(false)
  }

  const handleEditSave = async (s: any) => {
    if (!editTerms) return
    setSaving(true)
    try {
      await api.post('/client-vendor/invoice-settings', { vendorId: s.vendorId?._id || s.vendorId, paymentTerms: editTerms })
      await fetchSettings()
      setEditingId(null)
      setEditTerms('')
    } catch (e: any) {
      alert(e.response?.data?.error || 'Failed to update')
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this invoice setting?')) return
    try {
      await api.delete(`/client-vendor/invoice-settings/${id}`)
      await fetchSettings()
    } catch { /* */ }
  }

  const getLabel = (val: string) => PAYMENT_OPTIONS.find(o => o.value === val)?.label || val

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-md overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
        <Settings className="w-4 h-4 text-slate-500" />
        <h2 className="text-base font-semibold text-slate-900">Invoice Settings</h2>
        <span className="text-xs text-slate-400 ml-1">Configure payment terms per vendor</span>
      </div>

      {/* Add new */}
      <div className="px-5 py-4 border-b border-slate-50 bg-slate-50/50">
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Vendor</label>
            <select value={selectedVendor} onChange={e => setSelectedVendor(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400">
              <option value="">Select Vendor</option>
              {vendors.map(v => <option key={v._id} value={v._id}>{v.companyName}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-600 mb-1">Payment Terms</label>
            <select value={selectedTerms} onChange={e => setSelectedTerms(e.target.value)} disabled={!selectedVendor}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-400 disabled:opacity-50">
              <option value="">Select Terms</option>
              {PAYMENT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <button onClick={handleSave} disabled={!selectedVendor || !selectedTerms || saving}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="px-5 py-6 text-center"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-600 mx-auto" /></div>
      ) : settings.length === 0 ? (
        <div className="px-5 py-6 text-center text-sm text-slate-400">No invoice settings configured yet.</div>
      ) : (
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-5 py-2 text-left text-xs font-medium text-slate-500 uppercase">Vendor</th>
              <th className="px-5 py-2 text-left text-xs font-medium text-slate-500 uppercase">Payment Terms</th>
              <th className="px-5 py-2 text-right text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {settings.map((s: any) => (
              <tr key={s._id} className="hover:bg-slate-50">
                <td className="px-5 py-3 text-sm font-medium text-slate-900">{s.vendorId?.companyName || '—'}</td>
                <td className="px-5 py-3">
                  {editingId === s._id ? (
                    <select value={editTerms} onChange={e => setEditTerms(e.target.value)}
                      className="border border-slate-200 rounded-lg px-2 py-1 text-sm">
                      {PAYMENT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <span className="inline-flex px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">{getLabel(s.paymentTerms)}</span>
                  )}
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    {editingId === s._id ? (
                      <>
                        <button onClick={() => handleEditSave(s)} disabled={saving} className="text-green-600 hover:text-green-800"><Check className="w-4 h-4" /></button>
                        <button onClick={() => { setEditingId(null); setEditTerms('') }} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => { setEditingId(s._id); setEditTerms(s.paymentTerms) }} className="text-indigo-600 hover:text-indigo-800"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => handleDelete(s._id)} className="text-red-500 hover:text-red-700"><Trash2 className="w-4 h-4" /></button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default function MyVendorsPage() {
  const { refreshBYVStatus, isBYVEnabled } = useAuthStore()
  const navigate = useNavigate()
  const [vendors, setVendors] = useState<BYVVendor[]>([])
  const [loading, setLoading] = useState(true)
  const [byvChecked, setByvChecked] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [form, setForm] = useState({
    companyName: '',
    contactDetails: { primaryContact: '', email: '', phone: '' },
    addresses: { registered: { street: '', city: '', state: '', pincode: '' } },
    settings: { portalAccess: true, isActive: true },
  })

  // Refresh BYV status on mount to ensure it's current
  useEffect(() => {
    refreshBYVStatus().finally(() => setByvChecked(true))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchVendors = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await api.get('/client-vendor/list', { params: { search: search || undefined } })
      const list = res.data.data || []
      // Fetch credential status for each vendor
      const credResults = await Promise.allSettled(list.map((v: BYVVendor) => api.get(`/client-vendor/${v._id}/credentials`)))
      const enriched = list.map((v: BYVVendor, i: number) => ({
        ...v,
        credentialsPending: credResults[i].status === 'fulfilled'
          ? (credResults[i] as PromiseFulfilledResult<any>).value.data.data?.passwordPending ?? true
          : true,
        vendorUsername: credResults[i].status === 'fulfilled'
          ? (credResults[i] as PromiseFulfilledResult<any>).value.data.data?.username || ''
          : '',
      }))
      setVendors(enriched)
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load vendors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchVendors() }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      await api.delete(`/client-vendor/${deleteId}`)
      setDeleteId(null)
      fetchVendors()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete vendor')
      setDeleteId(null)
    } finally {
      setDeleting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await api.post('/client-vendor/onboard', form)
      setShowForm(false)
      setForm({
        companyName: '',
        contactDetails: { primaryContact: '', email: '', phone: '' },
        addresses: { registered: { street: '', city: '', state: '', pincode: '' } },
        settings: { portalAccess: true, isActive: true },
      })
      fetchVendors()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to onboard vendor')
    } finally {
      setSubmitting(false)
    }
  }

  if (!byvChecked) return null

  if (!isBYVEnabled()) {
    return (
      <>
<div>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center p-8 bg-white rounded-2xl border border-slate-100 shadow-md max-w-md">
              <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-slate-700 mb-2">BYV Not Enabled</h2>
              <p className="text-sm text-slate-500">The Bring Your Own Vendor feature is not enabled for your account. Contact your TradeNXT ™ admin.</p>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
<div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Vendors</h1>
            <p className="text-sm text-slate-500">Private vendors managed by your company</p>
          </div>
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search vendors..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400"
          />
        </div>

        {/* Vendor Cards */}
        {loading ? (
          <div className="flex justify-center py-16"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>
        ) : vendors.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-md p-16 text-center">
            <Building2 className="h-12 w-12 mx-auto mb-3 text-slate-300" />
            <p className="text-slate-900 font-bold text-lg">No vendors yet</p>
            <p className="text-slate-400 text-sm mt-1">Add your first private vendor to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendors.map(v => (
              <div key={v._id} className="bg-white rounded-2xl border border-slate-100 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                <div className="h-1 w-full bg-gradient-to-r from-indigo-500 to-purple-600" />
                <div className="p-5">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md">
                        <Building2 className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{v.companyName}</h3>
                        <p className="text-[10px] font-mono text-slate-400">{v.vendorCode}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${v.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                      {v.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Contact Details */}
                  <div className="space-y-1.5 text-xs mb-3">
                    {v.contactPerson?.name && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <span className="w-3.5 h-3.5 text-[10px] text-slate-400 flex items-center justify-center">👤</span>
                        <span>{v.contactPerson.name}</span>
                      </div>
                    )}
                    {v.contactPerson?.phone && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <span className="w-3.5 h-3.5 text-[10px] text-slate-400 flex items-center justify-center">📞</span>
                        <span>{v.contactPerson.phone}</span>
                      </div>
                    )}
                    {(v.address?.city || v.address?.state) && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <span className="w-3.5 h-3.5 text-[10px] text-slate-400 flex items-center justify-center">📍</span>
                        <span>{v.address.city}{v.address.state ? `, ${v.address.state}` : ''}</span>
                      </div>
                    )}
                  </div>

                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${v.portalAccess ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                      <KeyRound className="w-2.5 h-2.5" />
                      Portal: {v.portalAccess ? 'Enabled' : 'None'}
                    </span>
                    {v.credentialsPending && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        ⚠️ Credentials Pending
                      </span>
                    )}
                    {v.vendorUsername && (
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                        Username: {v.vendorUsername}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex gap-1.5">
                    <button onClick={() => navigate(`/my-vendors/${v._id}/edit`)}
                      className="flex-1 text-[10px] font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50 py-2 rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <Edit className="w-3 h-3" /> Edit
                    </button>
                    <button onClick={() => navigate(`/my-vendors/${v._id}/mapping`)}
                      className="flex-1 text-[10px] font-semibold text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 py-2 rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <GitMerge className="w-3 h-3" /> Mapping
                    </button>
                    <button onClick={() => navigate(`/my-vendors/${v._id}/configurations`)}
                      className="flex-1 text-[10px] font-semibold text-slate-600 hover:text-amber-700 hover:bg-amber-50 py-2 rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <KeyRound className="w-3 h-3" /> Creds
                    </button>
                    <button onClick={() => setDeleteId(v._id)}
                      className="flex-1 text-[10px] font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 py-2 rounded-xl flex items-center justify-center gap-1 transition-colors">
                      <Trash2 className="w-3 h-3" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Invoice Settings Section */}
        <InvoiceSettingsSection vendors={vendors} />

        {/* Add Vendor Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Add Private Vendor</h2>
                <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600 text-xl leading-none">&times;</button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Company Name *</label>
                  <input required value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Contact Name *</label>
                    <input required value={form.contactDetails.primaryContact}
                      onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, primaryContact: e.target.value } }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
                    <input required value={form.contactDetails.phone}
                      maxLength={10} inputMode="numeric"
                      onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, phone: e.target.value } }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email (for portal access)</label>
                  <input type="email" value={form.contactDetails.email}
                    onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, email: e.target.value } }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                    <input value={form.addresses.registered.city}
                      onChange={e => setForm(f => ({ ...f, addresses: { registered: { ...f.addresses.registered, city: e.target.value } } }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                    <input value={form.addresses.registered.state}
                      onChange={e => setForm(f => ({ ...f, addresses: { registered: { ...f.addresses.registered, state: e.target.value } } }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="portalAccess" checked={form.settings.portalAccess}
                    onChange={e => setForm(f => ({ ...f, settings: { ...f.settings, portalAccess: e.target.checked } }))}
                    className="rounded border-slate-300" />
                  <label htmlFor="portalAccess" className="text-sm text-slate-700">Enable vendor portal access</label>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)} className="flex-1 border border-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                    {submitting ? 'Adding...' : 'Add Vendor'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {/* Delete Confirmation Modal */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-xl">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Delete Vendor</h3>
              <p className="text-sm text-slate-600 mb-5">Are you sure? This will remove the vendor, their portal access, and all mapping data. This cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} disabled={deleting} className="flex-1 border border-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm hover:bg-slate-50 disabled:opacity-50">Cancel</button>
                <button onClick={handleDelete} disabled={deleting} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                  {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
