// Processes user data and server JWT from URL, writes to storage so Zustand hydrates correctly.
import { useAuthStore } from '../stores/authStore'

export function processIncomingToken(): boolean {
  const params = new URLSearchParams(window.location.search)
  const role = params.get('role')
  const userParam = params.get('user')
  const token = params.get('token') // server JWT passed from login portal

  if (!userParam && !role) {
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

  // Write user + server JWT to storage in zustand persist format
  const authState = {
    state: { user: userData, isAuthenticated: true, token: token || null },
    version: 0
  }

  try {
    sessionStorage.removeItem('auth-storage')
    localStorage.removeItem('auth-storage')
    sessionStorage.setItem('auth-storage', JSON.stringify(authState))
    localStorage.setItem('user', JSON.stringify(userData))
    useAuthStore.setState({ user: userData, isAuthenticated: true })
  } catch {
    return false
  }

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
