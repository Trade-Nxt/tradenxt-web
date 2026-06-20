import { useEffect, useState } from 'react'
import { Clock, Plus, Pencil, X, Check } from 'lucide-react'
import api from '@/services/api'
import Header from '@/components/Header'

interface TATRecord {
  _id: string
  vendorId: { _id: string; companyName: string } | null
  originCity: string
  destinationCity: string
  tatDays: number
  isActive: boolean
  createdAt: string
}

interface Vendor {
  _id: string
  companyName: string
}

const emptyForm = { vendorId: '', originCity: '', destinationCity: '', tatDays: 1 }

export default function CityTATPage() {
  const [records, setRecords]       = useState<TATRecord[]>([])
  const [vendors, setVendors]       = useState<Vendor[]>([])
  const [loading, setLoading]       = useState(true)
  const [showModal, setShowModal]   = useState(false)
  const [editRecord, setEditRecord] = useState<TATRecord | null>(null)
  const [form, setForm]             = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')

  // Filters
  const [filterVendor, setFilterVendor]   = useState('')
  const [filterOrigin, setFilterOrigin]   = useState('')
  const [filterDest, setFilterDest]       = useState('')

  const fetchRecords = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (filterVendor) params.vendorId = filterVendor
      if (filterOrigin) params.originCity = filterOrigin
      if (filterDest)   params.destinationCity = filterDest
      const res = await api.get('/tat', { params })
      setRecords(res.data.data || [])
    } catch { /* silent */ }
    finally { setLoading(false) }
  }

  const fetchVendors = async () => {
    try {
      const res = await api.get('/vendors')
      setVendors(res.data.vendors || res.data.data || [])
    } catch { /* silent */ }
  }

  useEffect(() => { fetchVendors() }, [])
  useEffect(() => { fetchRecords() }, [filterVendor, filterOrigin, filterDest])

  const openAdd = () => {
    setEditRecord(null)
    setForm(emptyForm)
    setError('')
    setShowModal(true)
  }

  const openEdit = (record: TATRecord) => {
    setEditRecord(record)
    setForm({
      vendorId: record.vendorId?._id || '',
      originCity: record.originCity,
      destinationCity: record.destinationCity,
      tatDays: record.tatDays
    })
    setError('')
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditRecord(null)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      if (editRecord) {
        await api.put(`/tat/${editRecord._id}`, { tatDays: form.tatDays })
      } else {
        await api.post('/tat', {
          vendorId: form.vendorId || undefined,
          originCity: form.originCity.trim(),
          destinationCity: form.destinationCity.trim(),
          tatDays: form.tatDays
        })
      }
      closeModal()
      fetchRecords()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeactivate = async (id: string) => {
    if (!confirm('Deactivate this TAT configuration?')) return
    try {
      await api.delete(`/tat/${id}`)
      fetchRecords()
    } catch { /* silent */ }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Page Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shadow">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">City-wise TAT Configuration</h1>
              <p className="text-sm text-slate-500">Define expected delivery days between city pairs</p>
            </div>
          </div>
          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-violet-600 text-white text-sm font-semibold rounded-lg hover:bg-violet-700 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add New TAT
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5">
          <select
            value={filterVendor}
            onChange={e => setFilterVendor(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400"
          >
            <option value="">All Vendors</option>
            <option value="platform">Platform Default</option>
            {vendors.map(v => (
              <option key={v._id} value={v._id}>{v.companyName}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Filter by origin city"
            value={filterOrigin}
            onChange={e => setFilterOrigin(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400 w-48"
          />
          <input
            type="text"
            placeholder="Filter by destination city"
            value={filterDest}
            onChange={e => setFilterDest(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-400 w-48"
          />
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Origin City</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Destination City</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Vendor</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">TAT (Days)</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400 text-sm">Loading...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400 text-sm">No TAT configurations found</td></tr>
              ) : records.map(record => (
                <tr key={record._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-slate-800">{record.originCity}</td>
                  <td className="px-5 py-3.5 text-slate-700">{record.destinationCity}</td>
                  <td className="px-5 py-3.5">
                    {record.vendorId
                      ? <span className="text-slate-700">{record.vendorId.companyName}</span>
                      : <span className="text-xs font-semibold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200">Platform Default</span>
                    }
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-semibold text-slate-900">{record.tatDays}</span>
                    <span className="text-slate-400 text-xs ml-1">days</span>
                  </td>
                  <td className="px-5 py-3.5">
                    {record.isActive
                      ? <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 w-fit"><Check className="w-3 h-3" />Active</span>
                      : <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">Inactive</span>
                    }
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEdit(record)}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      {record.isActive && (
                        <button
                          onClick={() => handleDeactivate(record._id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <X className="w-3 h-3" /> Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="font-bold text-slate-900">{editRecord ? 'Edit TAT' : 'Add New TAT'}</h2>
              <button onClick={closeModal} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors">
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{error}</div>
              )}

              {/* Vendor — only shown on create */}
              {!editRecord && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Vendor <span className="text-slate-400 font-normal">(leave blank for platform default)</span></label>
                  <select
                    value={form.vendorId}
                    onChange={e => setForm(f => ({ ...f, vendorId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
                  >
                    <option value="">Platform Default</option>
                    {vendors.map(v => (
                      <option key={v._id} value={v._id}>{v.companyName}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Origin City — only shown on create */}
              {!editRecord && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Origin City <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={form.originCity}
                    onChange={e => setForm(f => ({ ...f, originCity: e.target.value }))}
                    placeholder="e.g. Mumbai"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
              )}

              {/* Destination City — only shown on create */}
              {!editRecord && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Destination City <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={form.destinationCity}
                    onChange={e => setForm(f => ({ ...f, destinationCity: e.target.value }))}
                    placeholder="e.g. Delhi"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
                  />
                </div>
              )}

              {/* TAT Days */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">TAT Days <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.tatDays}
                  onChange={e => setForm(f => ({ ...f, tatDays: parseInt(e.target.value) || 1 }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-violet-600 rounded-lg hover:bg-violet-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
