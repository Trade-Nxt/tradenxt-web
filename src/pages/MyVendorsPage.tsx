import { useEffect, useState } from 'react'
import { Plus, Search, Building2, RefreshCw } from 'lucide-react'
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
}

export default function MyVendorsPage() {
  const { refreshBYVStatus, isBYVEnabled } = useAuthStore()
  const [vendors, setVendors] = useState<BYVVendor[]>([])
  const [loading, setLoading] = useState(true)
  const [byvChecked, setByvChecked] = useState(false)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string; portalUrl: string } | null>(null)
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
      setVendors(res.data.data || [])
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load vendors')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchVendors() }, [search]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const res = await api.post('/client-vendor/onboard', form)
      setShowForm(false)
      setForm({
        companyName: '',
        contactDetails: { primaryContact: '', email: '', phone: '' },
        addresses: { registered: { street: '', city: '', state: '', pincode: '' } },
        settings: { portalAccess: true, isActive: true },
      })
      if (res.data.data?.portalCredentials) {
        setCreatedCredentials(res.data.data.portalCredentials)
      }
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8 bg-white rounded-xl shadow max-w-md">
          <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-700 mb-2">BYV Not Enabled</h2>
          <p className="text-sm text-gray-500">The Bring Your Own Vendor feature is not enabled for your account. Contact your TradeNXT admin.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Vendors</h1>
          <p className="text-sm text-gray-500">Private vendors managed by your company</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
          <Plus className="w-4 h-4" /> Add Vendor
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search vendors..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Vendor list */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['Vendor Code', 'Company', 'Contact', 'City', 'Status', 'Portal'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-gray-400" /></td></tr>
            ) : vendors.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No vendors yet. Add your first private vendor.</td></tr>
            ) : vendors.map(v => (
              <tr key={v._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-mono text-gray-700">{v.vendorCode}</td>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{v.companyName}</td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  <div>{v.contactPerson?.name}</div>
                  <div className="text-xs text-gray-400">{v.contactPerson?.email}</div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{v.address?.city}, {v.address?.state}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${v.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {v.isActive ? v.status : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex px-2 py-0.5 text-xs rounded-full ${v.portalAccess ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                    {v.portalAccess ? 'Active' : 'None'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Vendor Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Add Private Vendor</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{error}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
                <input required value={form.companyName} onChange={e => setForm(f => ({ ...f, companyName: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Name *</label>
                  <input required value={form.contactDetails.primaryContact}
                    onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, primaryContact: e.target.value } }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                  <input required value={form.contactDetails.phone}
                    onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, phone: e.target.value } }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email (for portal access)</label>
                <input type="email" value={form.contactDetails.email}
                  onChange={e => setForm(f => ({ ...f, contactDetails: { ...f.contactDetails, email: e.target.value } }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <input value={form.addresses.registered.city}
                    onChange={e => setForm(f => ({ ...f, addresses: { registered: { ...f.addresses.registered, city: e.target.value } } }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <input value={form.addresses.registered.state}
                    onChange={e => setForm(f => ({ ...f, addresses: { registered: { ...f.addresses.registered, state: e.target.value } } }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="portalAccess" checked={form.settings.portalAccess}
                  onChange={e => setForm(f => ({ ...f, settings: { ...f.settings, portalAccess: e.target.checked } }))}
                  className="rounded border-gray-300" />
                <label htmlFor="portalAccess" className="text-sm text-gray-700">Enable vendor portal access (sends login credentials to email)</label>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                  {submitting ? 'Adding...' : 'Add Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Credentials Modal — shown after successful vendor creation */}
      {createdCredentials && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Vendor Created Successfully</h3>
                <p className="text-xs text-gray-500">Save these credentials — they won't be shown again</p>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3 font-mono text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Portal URL</span>
                <a href={createdCredentials.portalUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline truncate max-w-[200px]">{createdCredentials.portalUrl}</a>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Email</span>
                <span className="text-gray-900 font-medium">{createdCredentials.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Password</span>
                <span className="text-gray-900 font-bold tracking-wider">{createdCredentials.password}</span>
              </div>
            </div>
            <p className="text-xs text-amber-600 mt-3">⚠ These credentials are only shown here in non-production. In production, they are sent to the vendor's email.</p>
            <button
              onClick={() => setCreatedCredentials(null)}
              className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
