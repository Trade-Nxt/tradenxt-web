import { useEffect, useState } from 'react'
import { ArrowLeft, KeyRound, User, Clock, Eye, EyeOff } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '@/services/api'

export default function VendorConfigurationsPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [vendor, setVendor] = useState<any>(null)
  const [creds, setCreds] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const [vRes, cRes] = await Promise.all([
          api.get(`/client-vendor/vendor/${id}`),
          api.get(`/client-vendor/${id}/credentials`),
        ])
        setVendor(vRes.data.data)
        setCreds(cRes.data.data)
      } catch (e: any) {
        setError(e.response?.data?.error || 'Failed to load vendor credentials')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaveError('')
    setSaveSuccess('')
    if (password !== confirm) { setSaveError('Passwords do not match'); return }
    if (password.length < 6) { setSaveError('Password must be at least 6 characters'); return }
    setSaving(true)
    try {
      await api.post(`/client-vendor/${id}/set-password`, { password })
      setSaveSuccess('Password set successfully')
      setPassword('')
      setConfirm('')
      const cRes = await api.get(`/client-vendor/${id}/credentials`)
      setCreds(cRes.data.data)
    } catch (e: any) {
      setSaveError(e.response?.data?.error || 'Failed to set password')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" /></div>
  if (error) return <div className="p-6 text-red-600">{error}</div>

  return (
    <div className="max-w-lg mx-auto space-y-6 p-6">
      <button onClick={() => navigate('/my-vendors')} className="flex items-center text-gray-600 hover:text-gray-900 text-sm">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back to My Vendors
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vendor Configurations</h1>
        <p className="text-gray-500 text-sm">{vendor?.companyName} — {vendor?.vendorCode}</p>
      </div>

      {/* Username display */}
      <div className="bg-white rounded-xl shadow p-6 space-y-4">
        <div className="flex items-center gap-3">
          <User className="w-5 h-5 text-gray-400" />
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Vendor Username</p>
            <p className="text-lg font-mono font-semibold text-gray-900">{creds?.username || '—'}</p>
          </div>
        </div>

        {creds?.passwordPending ? (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-lg text-sm">
            <Clock className="w-4 h-4 flex-shrink-0" />
            Credential creation pending — no password has been set yet.
          </div>
        ) : (
          <div className="text-sm text-gray-500">
            Password last set: <span className="font-medium text-gray-700">{new Date(creds?.passwordSetAt).toLocaleDateString()}</span>
            {!creds?.canChangePassword && (
              <span className="ml-2 text-amber-600">· Locked for {creds?.daysUntilChangeable} more day(s)</span>
            )}
          </div>
        )}
      </div>

      {/* Set password form */}
      <div className="bg-white rounded-xl shadow p-6">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="w-5 h-5 text-gray-400" />
          <h2 className="text-base font-semibold text-gray-900">
            {creds?.passwordPending ? 'Set Password' : 'Change Password'}
          </h2>
        </div>

        {!creds?.canChangePassword && !creds?.passwordPending ? (
          <p className="text-sm text-gray-500">Password cannot be changed for another {creds?.daysUntilChangeable} day(s) (90-day lock policy).</p>
        ) : (
          <form onSubmit={handleSetPassword} className="space-y-4">
            {saveError && <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{saveError}</div>}
            {saveSuccess && <div className="bg-green-50 border border-green-200 text-green-700 px-3 py-2 rounded text-sm">{saveSuccess}</div>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-blue-500"
                  placeholder="Min. 6 characters"
                />
                <button type="button" onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  required
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-blue-500"
                  placeholder="Re-enter password"
                />
                <button type="button" onClick={() => setShowConfirm(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-400">Once set, the password cannot be changed for 90 days.</p>
            <button type="submit" disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : 'Set Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
