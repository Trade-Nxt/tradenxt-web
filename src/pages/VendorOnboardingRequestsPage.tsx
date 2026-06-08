import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, FileText, Users } from 'lucide-react'
import api from '@/services/api'
import { useAuthStore } from '@/stores/authStore'
import Header from '@/components/Header'

interface OnboardingRequest {
  _id: string
  requestCode: string
  companyName: string
  email: string
  phone: string
  categoriesCount: number
  status: string
  submittedAt: string
}

export default function VendorOnboardingRequestsPage() {
  const { refreshBYVStatus, isBYVEnabled } = useAuthStore()
  const [requests, setRequests] = useState<OnboardingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [byvChecked, setByvChecked] = useState(false)
  const [actionId, setActionId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { refreshBYVStatus().finally(() => setByvChecked(true)) }, [])

  const fetchRequests = async () => {
    try {
      setLoading(true)
      const res = await api.get('/client-vendor/onboarding-requests')
      setRequests(res.data.data || [])
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load onboarding requests')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (byvChecked && isBYVEnabled()) fetchRequests() }, [byvChecked])

  const handleApprove = async (id: string) => {
    setActionId(id)
    try {
      await api.post(`/client-vendor/onboarding-requests/${id}/approve`)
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
      await api.post(`/client-vendor/onboarding-requests/${showRejectModal}/reject`, { reason: rejectReason })
      setRequests(prev => prev.filter(r => r._id !== showRejectModal))
      setShowRejectModal(null)
      setRejectReason('')
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reject')
    } finally {
      setActionId(null)
    }
  }

  if (!byvChecked) return null

  if (!isBYVEnabled()) {
    return (
      <>
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center p-8 bg-white rounded-xl border border-slate-200 max-w-md">
              <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-slate-700 mb-2">BYV Not Enabled</h2>
              <p className="text-sm text-slate-500">The Bring Your Own Vendor feature is not enabled for your account.</p>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vendor Onboarding Requests</h1>
          <p className="text-sm text-slate-500 mt-1">Review and approve vendor onboarding requests submitted for your company</p>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                {['Request Code', 'Company', 'Email', 'Phone', 'Categories', 'Submitted', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center">
                  <div className="flex justify-center"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600" /></div>
                </td></tr>
              ) : requests.length === 0 ? (
                <tr><td colSpan={7} className="px-6 py-10 text-center">
                  <FileText className="h-10 w-10 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-500 font-medium">No pending onboarding requests</p>
                  <p className="text-slate-400 text-sm mt-1">All vendor onboarding requests have been reviewed.</p>
                </td></tr>
              ) : requests.map(r => (
                <tr key={r._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-sm font-mono text-slate-700">{r.requestCode}</td>
                  <td className="px-4 py-3 text-sm font-medium text-slate-900">{r.companyName}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{r.email}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{r.phone}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{r.categoriesCount}</td>
                  <td className="px-4 py-3 text-sm text-slate-500">{new Date(r.submittedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleApprove(r._id)}
                        disabled={actionId === r._id}
                        className="flex items-center gap-1 text-xs bg-green-600 hover:bg-green-700 text-white px-2.5 py-1 rounded-lg disabled:opacity-50"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => setShowRejectModal(r._id)}
                        disabled={actionId === r._id}
                        className="flex items-center gap-1 text-xs bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 rounded-lg disabled:opacity-50"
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
            <div className="bg-white rounded-xl w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Reject Onboarding Request</h2>
              <p className="text-sm text-slate-500 mb-4">Please provide a reason for rejection. The vendor will be notified.</p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                rows={3}
                placeholder="Enter rejection reason..."
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 mb-4"
              />
              <div className="flex gap-3">
                <button onClick={() => { setShowRejectModal(null); setRejectReason('') }} className="flex-1 px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50">Cancel</button>
                <button onClick={handleReject} disabled={!rejectReason.trim() || !!actionId} className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50">
                  {actionId ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
