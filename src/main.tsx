import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import './index.css'

/* After an update, a page that is still open may ask for a file that is gone. Load the new version, but not over and over */
addEventListener('vite:preloadError', () => {
  try {
    const last = Number(sessionStorage.getItem('shop-reloaded'))
    if (Date.now() - last < 30000) return
    sessionStorage.setItem('shop-reloaded', String(Date.now()))
    location.reload()
  } catch { /* without storage, CatchProblems offers the button */ }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </StrictMode>,
)
