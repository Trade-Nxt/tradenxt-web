// This runs BEFORE React renders — processes token from URL and writes to localStorage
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
    } catch { /* ignore */ }
  }
  if (!userData) {
    if (role) {
      userData = { role }
    } else {
      return false
    }
  }

  // Write to localStorage in the format zustand persist expects
  const authState = {
    state: { user: userData, token, isAuthenticated: true, isInitialized: true },
    version: 0
  }

  try {
    localStorage.removeItem('auth-storage')
    localStorage.setItem('auth-storage', JSON.stringify(authState))
    localStorage.setItem('authToken', token)
    if (userData) localStorage.setItem('user', JSON.stringify(userData))

    // Update live Zustand store so already-initialized store reflects correct state
    useAuthStore.setState({ token, user: userData, isAuthenticated: true, isInitialized: true })
  } catch {
    return false
  }

  // Redirect to /{clientHandle}/home
  const handle = userData?.clientHandle
  const homePath = handle ? `/${handle}/home` : '/home'
  window.history.replaceState({}, document.title, homePath)
  return true
}
