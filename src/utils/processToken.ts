// Processes user data from URL and writes to storage so Zustand hydrates correctly.
// Token is no longer stored here — Amplify manages the Cognito session internally.
import { useAuthStore } from '../stores/authStore'

export function processIncomingToken(): boolean {
  const params = new URLSearchParams(window.location.search)
  const role = params.get('role')
  const userParam = params.get('user')

  if (!userParam && !role) {
    // No incoming data — check if auth already exists (page refresh)
    const existing = sessionStorage.getItem('auth-storage') || localStorage.getItem('auth-storage')
    return !!existing
  }

  let userData: any = null
  if (userParam) {
    try {
      userData = JSON.parse(atob(userParam))
    } catch {
      return false
    }
  }
  if (!userData && role) {
    userData = { role }
  }
  if (!userData) return false

  // Write user to storage in zustand persist format — no token
  const authState = {
    state: { user: userData, isAuthenticated: true },
    version: 0
  }

  try {
    sessionStorage.removeItem('auth-storage')
    localStorage.removeItem('auth-storage')
    sessionStorage.setItem('auth-storage', JSON.stringify(authState))
    localStorage.setItem('user', JSON.stringify(userData))

    // Update live Zustand store
    useAuthStore.setState({ user: userData, isAuthenticated: true })
  } catch {
    return false
  }

  const handle = userData?.clientHandle
  const homePath = handle ? `/${handle}/home` : '/home'
  window.history.replaceState({}, document.title, homePath)
  return true
}
