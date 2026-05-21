import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, RefreshCw, FileText, ExternalLink } from 'lucide-react'
import api from '@/services/api'
import { useAuthStore } from '@/stores/authStore'

interface CatalogRequest {
  _id: string
  vendorId: { _id: string; companyName: string; vendorCode: string }
  uploadedBy: { firstName: string; lastName: string; email: string }
  fileName: string
  fileUrl: string
  fileSize: number
  status: string
  createdAt: string
}

export default function VendorApprovalQueuePage() {
  const { refreshBYVStatus, isBYVEnabled } = useAuthStore()
  const [requests, setRequests] = useState<CatalogRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [byvChecked, setByvChecked] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { refreshBYVStatus().finally(() => setByvChecked(true)) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const fetchQueue = async () => {
    try {
      setLoading(true)
      const res = await api.get('/client-vendor/approval-queue')
      setRequests(res.data.data || [])
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load approval queue')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchQueue() }, [])

  const handleApprove = async (id: string) => {
    setActionId(id)
    try {
      await api.post(`/client-vendor/approve/${id}`)
      setRequests(prev => prev.filter(r => r._id !== id))
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to approve')
    } finally {
      setActionId(null)
    }
  }

  const handleReject = async () => {
    if (!showRejectModal || !rejectReason.trim()) return
    setActionId(showRejectModal)
    try {
      await api.post(`/client-vendor/reject/${showRejectModal}`, { reason: rejectReason })
      setRequests(prev => prev.filter(r => r._id !== showRejectModal))
      setShowRejectModal(null)
      setRejectReason('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reject')
    } finally {
      setActionId(null)
    }
  }

  const formatSize = (bytes?: number) => {
    if (!bytes) return '—'
    return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`
  }

  if (!byvChecked) return null

  if (!isBYVEnabled()) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center p-8 bg-white rounded-xl shadow max-w-md">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-gray-700 mb-2">BYV Not Enabled</h2>
          <p className="text-sm text-gray-500">The Bring Your Own Vendor feature is not enabled for your account.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Approval Queue</h1>
        <p className="text-sm text-gray-500">Review and approve catalog uploads from your private vendors</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['Vendor', 'File', 'Size', 'Uploaded By', 'Date', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center"><RefreshCw className="w-5 h-5 animate-spin mx-auto text-gray-400" /></td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-500">No pending approvals.</td></tr>
            ) : requests.map(r => (
              <tr key={r._id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="text-sm font-medium text-gray-900">{r.vendorId?.companyName}</div>
                  <div className="text-xs text-gray-400">{r.vendorId?.vendorCode}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-700 truncate max-w-[180px]">{r.fileName}</span>
                    {r.fileUrl && (
                      <a href={r.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700 flex-shrink-0">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatSize(r.fileSize)}</td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {r.uploadedBy?.firstName} {r.uploadedBy?.lastName}
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {new Date(r.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleApprove(r._id)}
                      disabled={actionId === r._id}
                      className="flex items-center gap-1 text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg disabled:opacity-50"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => setShowRejectModal(r._id)}
                      disabled={actionId === r._id}
                      className="flex items-center gap-1 text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Reject Catalog Upload</h3>
            <p className="text-sm text-gray-600 mb-3">Please provide a reason for rejection. This will be visible to the vendor.</p>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Enter rejection reason..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => { setShowRejectModal(null); setRejectReason('') }} className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
              <button onClick={handleReject} disabled={!rejectReason.trim() || !!actionId} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                {actionId ? 'Rejecting...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
