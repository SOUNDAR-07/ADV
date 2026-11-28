import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

/**
 * DiagnosticErrorBoundary
 * 
 * An isolated React Error Boundary designed to guard the game against any
 * runtime exceptions occurring in the diagnostic overlay, telemetry polling,
 * or animation inspection UI.
 * 
 * Ensures that even in the event of an unhandled diagnostic failure, the primary
 * 3D WebGL Canvas, playable characters, physics, cinematic HUD, and audio remain
 * 100% active without causing black screens or app-wide unmounts.
 */
export default class DiagnosticErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('[DiagnosticErrorBoundary] Caught runtime exception in AvatarDebugPanel:', error, errorInfo)
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed top-20 left-6 z-40 max-w-xs w-full select-none pointer-events-auto">
          <div className="glass-panel p-3 border border-rose-500/50 shadow-2xl backdrop-blur-md bg-rose-950/80 text-rose-200 text-xs rounded">
            <div className="flex items-center gap-2 mb-1 text-rose-300 font-bold">
              <AlertTriangle size={14} className="text-rose-400 shrink-0" />
              <span>Diagnostic Panel Error</span>
            </div>
            <p className="text-[10px] text-rose-300/80 mb-2 truncate font-mono">
              {this.state.error?.message || 'Diagnostic UI error occurred.'}
            </p>
            <button
              onClick={this.handleReset}
              className="px-2 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[10px] font-bold flex items-center gap-1 transition-all"
            >
              <RotateCcw size={10} />
              <span>Recover Diagnostic Panel</span>
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
