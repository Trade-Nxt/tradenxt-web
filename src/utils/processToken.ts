// This runs BEFORE React renders — processes token from URL and writes to localStorage
// so that zustand persist middleware picks up the correct auth state on hydration.
import { useAuthStore } from '../stores/authStore'

export function processIncomingToken(): boolean {
  const TAG = '[processToken]'
  const fullUrl = window.location.href
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  const role = params.get('role')
  const userParam = params.get('user')

  console.log(TAG, 'URL:', fullUrl)
  console.log(TAG, 'token:', token ? `found (${token.substring(0, 20)}...)` : 'NOT FOUND')
  console.log(TAG, 'role:', role || 'NOT FOUND')
  console.log(TAG, 'user param:', userParam ? `found (${userParam.substring(0, 30)}...)` : 'NOT FOUND')

  if (!token) {
    // No token in URL — check if auth already exists in localStorage
    const existing = localStorage.getItem('auth-storage')
    const existingToken = localStorage.getItem('authToken')
    console.log(TAG, 'No URL token. Existing auth-storage:', existing ? 'YES' : 'NO', '| authToken:', existingToken ? 'YES' : 'NO')
    return false
  }

  // Parse user from URL (base64 encoded)
  let userData: any = null
  if (userParam) {
    try {
      userData = JSON.parse(atob(userParam))
      console.log(TAG, 'Decoded user:', { id: userData?.id, email: userData?.email, role: userData?.role })
    } catch (e) {
      console.error(TAG, 'Failed to decode user param:', e)
    }
  }
  // Fallback: at least set role
  if (!userData) {
    if (role) {
      userData = { role }
      console.log(TAG, 'Using fallback userData with role only:', role)
    } else {
      console.error(TAG, 'No user data and no role — cannot authenticate')
      return false
    }
  }

  // Write directly to localStorage in the format zustand persist expects
  const authState = {
    state: {
      user: userData,
      token: token,
      isAuthenticated: true
    },
    version: 0
  }

  try {
    // Clear any previous session first to prevent stale Zustand state
    localStorage.removeItem('auth-storage')
    localStorage.setItem('auth-storage', JSON.stringify(authState))
    localStorage.setItem('authToken', token)
    if (userData) {
      localStorage.setItem('user', JSON.stringify(userData))
    }
    console.log(TAG, '✅ Written to localStorage successfully')
    console.log(TAG, 'auth-storage:', JSON.stringify(authState).substring(0, 100) + '...')

    // Update the live Zustand in-memory store directly so the already-initialized
    // store reflects the correct user/role — localStorage writes alone are not
    // enough because Zustand reads localStorage only once during module init.
    useAuthStore.setState({
      token: token,
      user: userData,
      isAuthenticated: true
    })
  } catch (e) {
    console.error(TAG, '❌ Failed to write to localStorage:', e)
    return false
  }

  // Redirect to /{clientHandle}/home — do not stay on /login.
  // This avoids any race between Zustand hydration and the /login route guard.
  const handle = userData?.clientHandle
  const homePath = handle ? `/${handle}/home` : '/home'
  window.history.replaceState({}, document.title, homePath)
  console.log(TAG, 'URL set to:', homePath)
  return true
}
