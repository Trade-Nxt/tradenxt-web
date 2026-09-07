// This runs BEFORE React renders — processes token from URL and writes to storage
// so that zustand persist middleware picks up the correct auth state on hydration.
import { useAuthStore } from '../stores/authStore'

export function processIncomingToken(): boolean {
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  const role = params.get('role')
  const userParam = params.get('user')

  if (!token) return false

  // Parse user from URL (base64 encoded)
  let userData: any = null
  if (userParam) {
    try {
      userData = JSON.parse(atob(userParam))
    } catch { /* malformed base64 */ }
  }
  if (!userData) {
    if (role) {
      userData = { role }
    } else {
      return false
    }
  }

  // Write to both sessionStorage and localStorage so zustand persist hydrates correctly
  const authState = {
    state: { user: userData, token, isAuthenticated: true },
    version: 0
  }

  try {
    const serialized = JSON.stringify(authState)
    localStorage.setItem('auth-storage', serialized)
    localStorage.setItem('authToken', token)
    sessionStorage.setItem('auth-storage', serialized)
    sessionStorage.setItem('authToken', token)
    if (userData) localStorage.setItem('user', JSON.stringify(userData))
    // Set isInitialized: true so ProtectedRoute doesn't block on first render
    useAuthStore.setState({ token, user: userData, isAuthenticated: true, isInitialized: true })
    console.log('[processToken] state set:', useAuthStore.getState().isInitialized, useAuthStore.getState().isAuthenticated)
  } catch (e) {
    console.error('[processToken] failed:', e)
    return false
  }

  console.log('[processToken] replaceState to /home')
  window.history.replaceState({}, document.title, '/home')
  return true
}
