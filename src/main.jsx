import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { useGameState, characterState } from './state/useGameState'

if (typeof window !== 'undefined') {
  window.useGameState = useGameState
  window.characterState = characterState
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
