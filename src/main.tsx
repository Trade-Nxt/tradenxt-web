import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { processIncomingToken } from './utils/processToken'
import App from './App.tsx'
import './index.css'

// Process token from URL BEFORE React renders so zustand persist hydrates correctly
processIncomingToken()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
