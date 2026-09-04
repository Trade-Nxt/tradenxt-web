import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Amplify } from 'aws-amplify'
import { processIncomingToken } from './utils/processToken'
import App from './App.tsx'
import './index.css'

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_WEB_COGNITO_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_WEB_COGNITO_CLIENT_ID,
    },
  },
})

console.log('[main.tsx] Script executing. URL:', window.location.href)

// Process token from URL BEFORE React renders so zustand persist hydrates correctly
const tokenProcessed = processIncomingToken()
console.log('[main.tsx] processIncomingToken result:', tokenProcessed)
console.log('[main.tsx] localStorage state after processToken:', {
  authToken: !!localStorage.getItem('authToken'),
  authStorage: !!localStorage.getItem('auth-storage'),
  user: !!localStorage.getItem('user')
})

// Derive basename from stored clientHandle so all routes are prefixed with /{handle}
// CXO and customer dashboards are standalone — always use empty basename for them
function getBasename(): string {
  const path = window.location.pathname
  if (path.startsWith('/cxodashboard') || path.startsWith('/customerdashboard')) return ''
  try {
    const stored = localStorage.getItem('auth-storage')
    if (stored) {
      const parsed = JSON.parse(stored)
      const handle = parsed?.state?.user?.clientHandle
      if (handle) return `/${handle}`
    }
  } catch { /* fall through */ }
  return ''
}

const basename = getBasename()
console.log('[main.tsx] basename:', basename)

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
