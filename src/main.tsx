import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { processIncomingToken } from './utils/processToken'
import App from './App.tsx'
import './index.css'

// Process token from URL BEFORE React renders so zustand persist hydrates correctly
processIncomingToken()

// Derive basename from stored clientHandle so all routes are prefixed with /{handle}
// CXO and customer dashboards are standalone — always use empty basename for them
function getBasename(): string {
  const path = window.location.pathname
  if (path.startsWith('/cxodashboard') || path.startsWith('/customerdashboard')) return ''
  try {
    const stored = sessionStorage.getItem('auth-storage') || localStorage.getItem('auth-storage')
    if (stored) {
      const parsed = JSON.parse(stored)
      const handle = parsed?.state?.user?.clientHandle
      if (handle) return `/${handle}`
    }
  } catch { /* fall through */ }
  return ''
}

const basename = getBasename()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
