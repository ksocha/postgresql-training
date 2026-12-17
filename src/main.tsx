import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { engine } from './engine/client'
import './index.css'

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// warm up the database engine in the background so the first "Run" is fast
engine()
  .open('bookstore')
  .then((h) => engine().close(h))
