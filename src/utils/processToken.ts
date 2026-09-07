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
    localStorage.removeItem('auth-storage')
    localStorage.setItem('auth-storage', serialized)
    localStorage.setItem('authToken', token)
    sessionStorage.setItem('auth-storage', serialized)
    sessionStorage.setItem('authToken', token)
    if (userData) localStorage.setItem('user', JSON.stringify(userData))

    // Update the live Zustand in-memory store directly
    useAuthStore.setState({ token, user: userData, isAuthenticated: true })
  } catch {
    return false
  }

  // Redirect to /{clientHandle}/home
  const handle = userData?.clientHandle
  const homePath = handle ? `/${handle}/home` : '/home'
  window.history.replaceState({}, document.title, homePath)

  // If there's a clientHandle, the basename needs to be /{handle}.
  // Since getBasename() ran before this function wrote to storage, the
  // BrowserRouter was initialized with basename=''. Do a hard reload so
  // main.tsx re-runs with the correct basename derived from storage.
  if (handle) {
    window.location.replace(homePath)
    return true
  }

  return true
}
