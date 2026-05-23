import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, Package, Clock } from 'lucide-react'
import api from '@/services/api'
import Header from '@/components/Header'

interface RateCard {
  _id: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  productId: { _id: string; name: string; sku: string; images?: Array<{ url: string }> }
  basePrice: number
  unit: string
  gstRate: number
  hsnCode: string
  moq: number
  leadTimeDays: number
  cityPricing: Array<{ city: string; state?: string; price: number }>
  bulkSlabs: Array<{ minQty: number; maxQty: number | null; price: number }>
  validFrom: string
  validTo: string
  approvalStatus: string
  approvalNote?: string
  createdBy?: { firstName: string; lastName: string }
}

const STATUS_BADGE: Record<string, string> = {
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-600',
  pending_approval: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
}
const STATUS_LABEL: Record<string, string> = {
  active: 'Active', inactive: 'Inactive', pending_approval: 'Pending Approval', rejected: 'Rejected',
}

export default function RateCardApprovalsPage() {
  const [cards, setCards] = useState<RateCard[]>([])
  const [loading, setLoading] = useState(true)
  const [noteModal, setNoteModal] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'pending' | 'all'>('pending')
  const [allCards, setAllCards] = useState<RateCard[]>([])

  useEffect(() => { fetchPending(); fetchAll() }, [])

  const fetchPending = async () => {
    setLoading(true)
    try {
      const res = await api.get('/vendor-rate-cards/pending-approvals')
      setCards(res.data?.data || [])
    } catch { setError('Failed to load pending approvals') }
    finally { setLoading(false) }
  }

  const fetchAll = async () => {
    try {
      const res = await api.get('/vendor-rate-cards/my-rate-cards', { params: { limit: 100 } })
      // central admin can't call my-rate-cards (vendor only), so use pending-approvals with all statuses via getAll
      // We'll fetch all via a different approach — just show pending for now
    } catch {}
  }

  const handleAction = async () => {
    if (!noteModal) return
    if (noteModal.action === 'reject' && !note.trim()) {
      setError('Please provide a rejection reason')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await api.patch(`/vendor-rate-cards/${noteModal.id}/${noteModal.action}`, { note })
      setNoteModal(null)
      setNote('')
      fetchPending()
    } catch (err: any) {
      setError(err.response?.data?.error || 'Action failed')
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rate Card Approvals</h1>
          <p className="text-slate-500 text-sm mt-1">Review and approve vendor rate cards submitted for your company</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
            <div className="bg-yellow-50 p-2.5 rounded-lg"><Clock className="h-5 w-5 text-yellow-600" /></div>
            <div><p className="text-xs text-slate-500">Pending</p><p className="text-xl font-bold text-slate-900">{cards.length}</p></div>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm text-slate-500">Vendor rate cards awaiting your approval. Once approved, the rate card becomes active.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead className="bg-slate-50">
                <tr>
                  {['Vendor', 'Product / SKU', 'Base Price', 'GST', 'MOQ', 'Lead Time', 'Validity', 'Status', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={9} className="px-6 py-10 text-center">
                    <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600" /></div>
                  </td></tr>
                ) : cards.length === 0 ? (
                  <tr><td colSpan={9} className="px-6 py-10 text-center">
                    <Package className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                    <p className="text-slate-500 font-medium">No pending approvals</p>
                    <p className="text-slate-400 text-sm mt-1">All vendor rate cards have been reviewed.</p>
                  </td></tr>
                ) : cards.map(rc => (
                  <tr key={rc._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium text-slate-900">{rc.vendorId?.companyName}</div>
                      <div className="text-xs text-slate-500">{rc.vendorId?.vendorCode}</div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {rc.productId?.images?.[0]?.url
                            ? <img src={rc.productId.images[0].url} alt={rc.productId.name} className="w-full h-full object-contain p-0.5" />
                            : <Package className="w-3.5 h-3.5 text-slate-400" />}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900 max-w-[160px] truncate">{rc.productId?.name}</div>
                          <div className="text-xs text-slate-500">{rc.productId?.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900 whitespace-nowrap">₹{rc.basePrice.toLocaleString()}/{rc.unit}</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{rc.gstRate}%</td>
                    <td className="px-4 py-3 text-sm text-slate-600">{rc.moq}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">{rc.leadTimeDays}d</td>
                    <td className="px-4 py-3 text-sm whitespace-nowrap">
                      <div className="text-xs text-slate-700">{formatDate(rc.validFrom)}</div>
                      <div className="text-xs text-slate-500">to {formatDate(rc.validTo)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 text-xs font-semibold rounded-full ${STATUS_BADGE[rc.approvalStatus]}`}>
                        {STATUS_LABEL[rc.approvalStatus]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-2">
                        <button onClick={() => { setNoteModal({ id: rc._id, action: 'approve' }); setNote(''); setError('') }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded-lg">
                          <CheckCircle className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => { setNoteModal({ id: rc._id, action: 'reject' }); setNote(''); setError('') }}
                          className="flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded-lg">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Note Modal */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-1">{noteModal.action === 'approve' ? 'Approve' : 'Reject'} Rate Card</h2>
            <p className="text-sm text-slate-500 mb-4">{noteModal.action === 'reject' ? 'Provide a reason so the vendor can resubmit.' : 'Optionally add a note for the vendor.'}</p>
            {error && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm mb-3">{error}</div>}
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={3}
              placeholder={noteModal.action === 'reject' ? 'Rejection reason (required)...' : 'Note (optional)...'}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 mb-4" />
            <div className="flex gap-3">
              <button onClick={() => { setNoteModal(null); setNote(''); setError('') }} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
              <button onClick={handleAction} disabled={submitting}
                className={`flex-1 px-4 py-2 text-white rounded-lg text-sm disabled:opacity-50 ${noteModal.action === 'approve' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
                {submitting ? 'Processing...' : noteModal.action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
