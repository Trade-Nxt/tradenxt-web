import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '@/stores/authStore'
import { Camera, Eye, EyeOff, KeyRound, Lock, X, ZoomIn, ZoomOut } from 'lucide-react'
import api from '@/services/api'
import Cropper from 'react-easy-crop'
import type { Area } from 'react-easy-crop'

export default function ProfilePage() {
  const { user } = useAuthStore()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)

  // Crop state
  const [cropModalOpen, setCropModalOpen] = useState(false)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  // Change password state
  const [showChangePw, setShowChangePw] = useState(false)
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' })
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwSuccess, setPwSuccess] = useState('')
  const [pwSaving, setPwSaving] = useState(false)

  useEffect(() => {
    api.get('/auth/me').then(res => {
      setProfile(res.data.user)
    }).catch(() => {
      setProfile({
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        email: user?.email || '',
        phone: '',
        role: user?.role || '',
        profileImage: null,
        companyName: null,
        branchName: null,
      })
    }).finally(() => setLoading(false))
  }, [])

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setImageSrc(reader.result as string)
      setCrop({ x: 0, y: 0 })
      setZoom(1)
      setCropModalOpen(true)
    }
    reader.readAsDataURL(file)
    // Reset input so same file can be re-selected
    e.target.value = ''
  }

  const onCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels)
  }, [])

  const handleCropSave = async () => {
    if (!imageSrc || !croppedAreaPixels) return
    setUploading(true)
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels)

      const formData = new FormData()
      formData.append('avatar', croppedBlob, 'avatar.jpg')
      const { data } = await api.post('/auth/profile/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setProfile((p: any) => ({ ...p, profileImage: data.profileImage }))
      useAuthStore.setState((state: any) => ({
        user: state.user ? { ...state.user, profileImage: data.profileImage } : null
      }))
      setCropModalOpen(false)
      setImageSrc(null)
    } catch { /* silent */ }
    finally { setUploading(false) }
  }

  const handleRemovePhoto = async () => {
    setUploading(true)
    try {
      await api.put('/auth/profile', { profileImage: null })
      setProfile((p: any) => ({ ...p, profileImage: null }))
      useAuthStore.setState((state: any) => ({
        user: state.user ? { ...state.user, profileImage: null } : null
      }))
    } catch { /* silent */ }
    finally { setUploading(false) }
  }

  const handleChangePassword = async () => {
    setPwError('')
    setPwSuccess('')
    if (!pwForm.currentPassword || !pwForm.newPassword) {
      setPwError('Both fields are required'); return
    }
    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters'); return
    }
    setPwSaving(true)
    try {
      // Get Cognito access token from active session
      const { fetchAuthSession } = await import('aws-amplify/auth')
      const session = await fetchAuthSession()
      const cognitoAccessToken = session.tokens?.accessToken?.toString()
      if (!cognitoAccessToken) {
        setPwError('Session expired. Please log in again.'); return
      }
      await api.post('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
        cognitoAccessToken,
      })
      setPwSuccess('Password changed successfully')
      setPwForm({ currentPassword: '', newPassword: '' })
    } catch (err: any) {
      setPwError(err.response?.data?.error || 'Failed to change password')
    } finally { setPwSaving(false) }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const initials = `${profile?.firstName?.charAt(0) || ''}${profile?.lastName?.charAt(0) || ''}`
  const roleLabel = profile?.role === 'central_admin' ? 'Central Admin'
    : profile?.role === 'branch_admin' ? 'Branch Admin'
    : profile?.role === 'super_admin' ? 'Super Admin' : profile?.role || '—'

  return (
    <div className="p-4 lg:p-6 w-full">
      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">

        {/* ═══ LEFT SIDEBAR ═══ */}
        <div className="space-y-6">
          {/* Avatar Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col items-center">
            <div className="relative group mb-4">
              {profile?.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt="Profile"
                  className="w-56 h-56 rounded-2xl object-cover border-4 border-slate-100 shadow-md"
                />
              ) : (
                <div className="w-56 h-56 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center border-4 border-slate-100 shadow-md">
                  <span className="text-white text-5xl font-bold">{initials}</span>
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 rounded-2xl bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
              >
                <Camera className="w-8 h-8 text-white" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/jpg"
                onChange={onFileSelect}
                className="hidden"
              />
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
            >
              {uploading ? 'Uploading…' : 'Upload Photo'}
            </button>
            {profile?.profileImage && (
              <button
                onClick={handleRemovePhoto}
                disabled={uploading}
                className="text-xs font-medium text-red-500 hover:text-red-600 transition-colors disabled:opacity-50"
              >
                Remove Photo
              </button>
            )}
            <p className="text-[11px] text-slate-400 mt-1">JPG or PNG, max 10MB</p>
          </div>

          {/* Account Management */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Account Management</h3>
            <button
              onClick={() => { setShowChangePw(true); setPwError(''); setPwSuccess(''); setPwForm({ currentPassword: '', newPassword: '' }); setShowCurrentPw(false); setShowNewPw(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-xl transition-colors text-left"
            >
              <Lock className="w-4 h-4 text-slate-400" />
              Change Password
            </button>
          </div>
        </div>

        {/* ═══ RIGHT CONTENT ═══ */}
        <div className="space-y-6">
          {/* Profile Information */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Profile Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <Field label="First Name" value={profile?.firstName} />
              <Field label="Last Name" value={profile?.lastName} />
              <Field label="Role" value={roleLabel} />
              <Field label="User Type" value={profile?.userType?.replace('_', ' ')} />
              {profile?.companyName && <Field label="Company" value={profile.companyName} />}
              {profile?.branchName && <Field label="Branch" value={profile.branchName} />}
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
              <Field label="Email" value={profile?.email} />
              <Field label="Phone" value={profile?.phone || '—'} />
            </div>
          </div>
        </div>
      </div>

      {/* ═══ CROP MODAL ═══ */}
      {cropModalOpen && imageSrc && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Crop Photo</h3>
              <button onClick={() => { setCropModalOpen(false); setImageSrc(null); }}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative w-full h-80 bg-slate-900">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="rect"
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <div className="px-6 py-4 space-y-4">
              {/* Zoom control */}
              <div className="flex items-center gap-3">
                <ZoomOut className="w-4 h-4 text-slate-400" />
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={e => setZoom(Number(e.target.value))}
                  className="flex-1 h-1.5 bg-slate-200 rounded-full appearance-none cursor-pointer accent-primary"
                />
                <ZoomIn className="w-4 h-4 text-slate-400" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setCropModalOpen(false); setImageSrc(null); }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleCropSave} disabled={uploading}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {uploading ? 'Uploading…' : 'Save Photo'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CHANGE PASSWORD MODAL ═══ */}
      {showChangePw && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100">
              <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center">
                <KeyRound className="w-4 h-4 text-slate-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Change Password</h3>
            </div>
            <div className="p-6 space-y-4">
              {pwError && <p className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{pwError}</p>}
              {pwSuccess && <p className="text-sm text-green-600 bg-green-50 border border-green-200 px-3 py-2 rounded-lg">{pwSuccess}</p>}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">Current Password</label>
                <div className="relative">
                  <input type={showCurrentPw ? 'text' : 'password'} value={pwForm.currentPassword}
                    onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                    autoComplete="off"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
                  <button type="button" onClick={() => setShowCurrentPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showCurrentPw ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">New Password</label>
                <div className="relative">
                  <input type={showNewPw ? 'text' : 'password'} value={pwForm.newPassword}
                    onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                    autoComplete="new-password"
                    placeholder="Min 8 characters"
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary" />
                  <button type="button" onClick={() => setShowNewPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showNewPw ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => { setShowChangePw(false); setPwForm({ currentPassword: '', newPassword: '' }); setPwError(''); setPwSuccess(''); setShowCurrentPw(false); setShowNewPw(false); }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl text-sm transition-colors">
                  Cancel
                </button>
                <button onClick={handleChangePassword} disabled={pwSaving}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {pwSaving ? 'Saving…' : 'Update Password'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Field({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">{label}</p>
      <p className="text-sm font-medium text-slate-800 bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5">
        {value || '—'}
      </p>
    </div>
  )
}

// ── Helper: crop image to blob ──
async function getCroppedImg(imageSrc: string, pixelCrop: Area): Promise<Blob> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(
    image,
    pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height,
    0, 0, pixelCrop.width, pixelCrop.height
  )
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), 'image/jpeg', 0.92)
  })
}

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.addEventListener('load', () => resolve(img))
    img.addEventListener('error', (e) => reject(e))
    img.crossOrigin = 'anonymous'
    img.src = url
  })
}
